import { Id, newId } from './id';

export interface Prompt {
  id: Id;
  title: string;
  text: string;
  tags: string[];
  createdAt: number;
  updatedAt: number;
  /** True for seeded sample data, so it can be shown as such and removed in bulk. */
  example?: boolean;
}

export function createPrompt(partial: Partial<Prompt> = {}): Prompt {
  const now = Date.now();
  return {
    id: partial.id ?? newId(),
    title: partial.title ?? '',
    text: partial.text ?? '',
    tags: partial.tags ?? [],
    createdAt: partial.createdAt ?? now,
    updatedAt: partial.updatedAt ?? now,
    example: partial.example ?? false,
  };
}
