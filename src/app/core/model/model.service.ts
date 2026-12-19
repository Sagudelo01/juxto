import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CompletionChunk, CompletionRequest, CompletionResult } from './chat';
import { ModelConnector } from './model-connector';
import { MockConnector } from './mock-connector';
import { OpenAiConnector } from './openai-connector';
import { RateLimiter } from './rate-limiter';
import { SettingsService } from '../settings/settings.service';

/**
 * Chooses the connector based on the current settings and runs every request
 * through a rate limiter derived from the user's requests-per-minute and
 * concurrency preferences.
 */
@Injectable({ providedIn: 'root' })
export class ModelService {
  private readonly settings = inject(SettingsService);
  private readonly openai = inject(OpenAiConnector);
  private readonly mock = inject(MockConnector);

  private limiter: RateLimiter | null = null;
  private limiterKey = '';

  stream(request: CompletionRequest, signal?: AbortSignal): Observable<CompletionChunk> {
    const connector = this.connector();
    return this.rateLimiter().schedule(() => connector.stream(request, signal));
  }

  complete(request: CompletionRequest, signal?: AbortSignal): Promise<CompletionResult> {
    const startedAt = Date.now();
    let text = '';
    return new Promise<CompletionResult>((resolve, reject) => {
      this.stream(request, signal).subscribe({
        next: (chunk) => {
          text += chunk.delta;
        },
        error: reject,
        complete: () =>
          resolve({ text, modelLabel: request.model, latencyMs: Date.now() - startedAt }),
      });
    });
  }

  private connector(): ModelConnector {
    return this.settings.settings().provider === 'openai' ? this.openai : this.mock;
  }

  private rateLimiter(): RateLimiter {
    const { requestsPerMinute, maxConcurrentRequests } = this.settings.settings();
    const key = `${requestsPerMinute}:${maxConcurrentRequests}`;
    if (!this.limiter || this.limiterKey !== key) {
      this.limiter = new RateLimiter({
        maxConcurrent: Math.max(1, maxConcurrentRequests),
        minIntervalMs: requestsPerMinute > 0 ? Math.ceil(60_000 / requestsPerMinute) : 0,
      });
      this.limiterKey = key;
    }
    return this.limiter;
  }
}
