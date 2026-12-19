import { vi } from 'vitest';
import { CompletionRequest } from './chat';
import { MockConnector, buildMockAnswer } from './mock-connector';

function request(content: string, model = 'mock'): CompletionRequest {
  return { model, messages: [{ role: 'user', content }] };
}

describe('mock connector', () => {
  it('is deterministic for the same input', () => {
    expect(buildMockAnswer(request('Explain closures'))).toBe(
      buildMockAnswer(request('Explain closures')),
    );
  });

  it('varies the answer with the model label', () => {
    const a = buildMockAnswer(request('Explain closures', 'model-a'));
    const b = buildMockAnswer(request('Explain closures', 'model-b'));
    expect(a).not.toBe(b);
  });

  it('streams the full answer word by word', async () => {
    vi.useFakeTimers();
    try {
      const connector = new MockConnector();
      const expected = buildMockAnswer(request('Hello there'));
      let received = '';
      let completed = false;
      connector.stream(request('Hello there')).subscribe({
        next: (chunk) => (received += chunk.delta),
        complete: () => (completed = true),
      });
      await vi.advanceTimersByTimeAsync(5000);
      expect(received).toBe(expected);
      expect(completed).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});
