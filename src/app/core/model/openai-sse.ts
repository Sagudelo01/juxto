interface OpenAiStreamChunk {
  choices?: { delta?: { content?: string } }[];
}

export interface SseEvent {
  done: boolean;
  delta: string;
}

/**
 * Splits a raw buffer into complete server-sent events, keeping any trailing
 * partial event so it can be prepended to the next chunk.
 */
export function splitSseEvents(buffer: string): { events: string[]; rest: string } {
  const parts = buffer.split('\n\n');
  const rest = parts.pop() ?? '';
  return { events: parts.filter((part) => part.trim().length > 0), rest };
}

/** Returns the `data:` payloads carried by one SSE event block. */
export function dataPayloads(eventBlock: string): string[] {
  const payloads: string[] = [];
  for (const line of eventBlock.split('\n')) {
    const trimmed = line.trimStart();
    if (trimmed.startsWith('data:')) {
      payloads.push(trimmed.slice('data:'.length).trim());
    }
  }
  return payloads;
}

/** Interprets one OpenAI-compatible `data:` payload. */
export function parseDataPayload(payload: string): SseEvent {
  if (payload === '[DONE]') {
    return { done: true, delta: '' };
  }
  try {
    const chunk = JSON.parse(payload) as OpenAiStreamChunk;
    return { done: false, delta: chunk.choices?.[0]?.delta?.content ?? '' };
  } catch {
    return { done: false, delta: '' };
  }
}
