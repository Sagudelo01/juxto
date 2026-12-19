export type ChatRole = 'system' | 'user' | 'assistant';

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export interface CompletionRequest {
  model: string;
  messages: ChatMessage[];
  temperature?: number;
}

/** A single streamed fragment of the model's answer. */
export interface CompletionChunk {
  delta: string;
}

export interface CompletionResult {
  text: string;
  modelLabel: string;
  latencyMs: number;
}
