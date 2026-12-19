import { Id, newId } from './id';

export interface Prompt {
  id: Id;
  title: string;
  text: string;
  tags: string[];
  createdAt: number;
  updatedAt: number;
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
  };
}
