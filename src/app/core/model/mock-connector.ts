import { Injectable } from '@angular/core';
import { Observable, concatMap, from, map, timer } from 'rxjs';
import { ChatMessage, CompletionChunk, CompletionRequest } from './chat';
import { ModelConnector } from './model-connector';

const OPENERS = [
  'Here is a concise take on',
  'In short, when considering',
  'A reasonable answer to',
  'To address',
];

const BODIES = [
  'The key is to weigh the trade-offs carefully and favour the simplest option that works.',
  'Start from the requirements, then validate each assumption against a concrete example.',
  'There are a few viable paths; the right one depends on the constraints you care about most.',
  'Break the problem into smaller parts and solve the riskiest part first.',
];

const CLOSERS = [
  'Let me know if you want this expanded.',
  'That should be enough to get started.',
  'Adjust the details to fit your context.',
  'Happy to go deeper on any part.',
];

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function lastUserContent(messages: ChatMessage[]): string {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const message = messages[i];
    if (message.role === 'user') {
      return message.content;
    }
  }
  return '';
}

function firstWords(text: string, count: number): string {
  return text.trim().split(/\s+/).slice(0, count).join(' ');
}

/** Produces deterministic, offline answers so the app works without an API key. */
export function buildMockAnswer(request: CompletionRequest): string {
  const prompt = lastUserContent(request.messages);
  const seed = hashString(`${request.model}:${prompt}`);
  const opener = OPENERS[seed % OPENERS.length];
  const body = BODIES[(seed >> 4) % BODIES.length];
  const closer = CLOSERS[(seed >> 8) % CLOSERS.length];
  const topic = prompt.trim().length > 0 ? firstWords(prompt, 8) : 'your question';
  return `${opener} ${topic}. ${body} ${closer}`;
}

@Injectable({ providedIn: 'root' })
export class MockConnector implements ModelConnector {
  readonly kind = 'mock' as const;

  /** Delay between streamed words; small so the demo feels live without lag. */
  delayMs = 25;

  stream(request: CompletionRequest): Observable<CompletionChunk> {
    const words = buildMockAnswer(request).split(' ');
    return from(words).pipe(
      concatMap((word, index) =>
        timer(index === 0 ? 0 : this.delayMs).pipe(
          map(() => ({ delta: index === 0 ? word : ` ${word}` })),
        ),
      ),
    );
  }
}
