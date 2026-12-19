import { Observable } from 'rxjs';
import { CompletionChunk, CompletionRequest } from './chat';
import { ProviderKind } from '../settings/settings.service';

export interface ModelConnector {
  readonly kind: ProviderKind;
  /**
   * Streams the model's answer as a sequence of text fragments. The observable
   * completes when the answer is finished and errors on transport or API
   * failures. Passing an aborted signal cancels the underlying request.
   */
  stream(request: CompletionRequest, signal?: AbortSignal): Observable<CompletionChunk>;
}
