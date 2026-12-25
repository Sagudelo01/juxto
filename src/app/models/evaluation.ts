import { Id, newId } from './id';

export type ResponseSource = 'manual' | 'api' | 'mock';
export type Side = 'a' | 'b';
export type Verdict = Side | 'tie' | null;

export interface ModelResponse {
  text: string;
  /** Human-readable label for the model that produced this response. */
  modelLabel: string;
  source: ResponseSource;
  /** Round-trip time in milliseconds, when the response came from an API. */
  latencyMs: number | null;
  createdAt: number;
}

export interface CriterionScore {
  criterionId: Id;
  scoreA: number | null;
  scoreB: number | null;
}

export interface Evaluation {
  id: Id;
  /** The prompt text as evaluated, copied so the record stays self-contained. */
  promptText: string;
  /** Optional link back to a stored prompt. */
  promptId: Id | null;
  /** Optional link to the rubric used; scores reference its criteria. */
  rubricId: Id | null;
  responseA: ModelResponse;
  responseB: ModelResponse;
  scores: CriterionScore[];
  justification: string;
  verdict: Verdict;
  createdAt: number;
  updatedAt: number;
  /** True for seeded sample data, so it can be shown as such and removed in bulk. */
  example?: boolean;
}

export function createResponse(partial: Partial<ModelResponse> = {}): ModelResponse {
  return {
    text: partial.text ?? '',
    modelLabel: partial.modelLabel ?? '',
    source: partial.source ?? 'manual',
    latencyMs: partial.latencyMs ?? null,
    createdAt: partial.createdAt ?? Date.now(),
  };
}

export function createEvaluation(partial: Partial<Evaluation> = {}): Evaluation {
  const now = Date.now();
  return {
    id: partial.id ?? newId(),
    promptText: partial.promptText ?? '',
    promptId: partial.promptId ?? null,
    rubricId: partial.rubricId ?? null,
    responseA: partial.responseA ?? createResponse(),
    responseB: partial.responseB ?? createResponse(),
    scores: partial.scores ?? [],
    justification: partial.justification ?? '',
    verdict: partial.verdict ?? null,
    createdAt: partial.createdAt ?? now,
    updatedAt: partial.updatedAt ?? now,
    example: partial.example ?? false,
  };
}
