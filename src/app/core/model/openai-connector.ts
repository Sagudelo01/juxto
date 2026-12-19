import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CompletionChunk, CompletionRequest } from './chat';
import { ModelConnector } from './model-connector';
import { dataPayloads, parseDataPayload, splitSseEvents } from './openai-sse';
import { SettingsService } from '../settings/settings.service';

/** Talks to any OpenAI-compatible Chat Completions endpoint, including Ollama. */
@Injectable({ providedIn: 'root' })
export class OpenAiConnector implements ModelConnector {
  readonly kind = 'openai' as const;

  private readonly settings = inject(SettingsService);

  stream(request: CompletionRequest, signal?: AbortSignal): Observable<CompletionChunk> {
    return new Observable<CompletionChunk>((subscriber) => {
      const controller = new AbortController();
      const onAbort = (): void => controller.abort();
      if (signal) {
        if (signal.aborted) {
          controller.abort();
        } else {
          signal.addEventListener('abort', onAbort);
        }
      }

      void this.run(request, controller.signal, subscriber).catch((error: unknown) => {
        if (!controller.signal.aborted) {
          subscriber.error(error);
        }
      });

      return () => {
        if (signal) {
          signal.removeEventListener('abort', onAbort);
        }
        controller.abort();
      };
    });
  }

  private async run(
    request: CompletionRequest,
    signal: AbortSignal,
    subscriber: { next: (chunk: CompletionChunk) => void; complete: () => void },
  ): Promise<void> {
    const { baseUrl, apiKey, temperature } = this.settings.settings();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (apiKey) {
      headers['Authorization'] = `Bearer ${apiKey}`;
    }

    const response = await fetch(`${trimTrailingSlash(baseUrl)}/chat/completions`, {
      method: 'POST',
      headers,
      signal,
      body: JSON.stringify({
        model: request.model,
        messages: request.messages,
        temperature: request.temperature ?? temperature,
        stream: true,
      }),
    });

    if (!response.ok) {
      throw new Error(`Model request failed: ${response.status} ${response.statusText}`);
    }
    if (!response.body) {
      throw new Error('Model response had no body to stream.');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    for (;;) {
      const { value, done } = await reader.read();
      if (done) {
        break;
      }
      buffer += decoder.decode(value, { stream: true });
      const { events, rest } = splitSseEvents(buffer);
      buffer = rest;
      for (const event of events) {
        for (const payload of dataPayloads(event)) {
          const parsed = parseDataPayload(payload);
          if (parsed.done) {
            subscriber.complete();
            return;
          }
          if (parsed.delta) {
            subscriber.next({ delta: parsed.delta });
          }
        }
      }
    }
    subscriber.complete();
  }
}

function trimTrailingSlash(url: string): string {
  return url.replace(/\/+$/, '');
}
