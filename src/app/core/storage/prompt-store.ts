import { Injectable, inject, signal } from '@angular/core';
import { Prompt } from '../../models/prompt';
import { DatabaseService } from './database';

@Injectable({ providedIn: 'root' })
export class PromptStore {
  private readonly database = inject(DatabaseService);
  private readonly items = signal<Prompt[]>([]);

  readonly prompts = this.items.asReadonly();

  async load(): Promise<void> {
    const db = await this.database.db();
    const all = await db.getAll('prompts');
    this.items.set(sortByUpdatedDesc(all));
  }

  async get(id: string): Promise<Prompt | undefined> {
    const db = await this.database.db();
    return db.get('prompts', id);
  }

  async save(prompt: Prompt): Promise<Prompt> {
    const db = await this.database.db();
    const next: Prompt = { ...prompt, updatedAt: Date.now() };
    await db.put('prompts', next);
    await this.load();
    return next;
  }

  /** Stores many prompts in a single transaction, used by bulk import. */
  async saveMany(prompts: Prompt[]): Promise<void> {
    const db = await this.database.db();
    const tx = db.transaction('prompts', 'readwrite');
    await Promise.all(prompts.map((prompt) => tx.store.put(prompt)));
    await tx.done;
    await this.load();
  }

  async remove(id: string): Promise<void> {
    const db = await this.database.db();
    await db.delete('prompts', id);
    await this.load();
  }

  async clear(): Promise<void> {
    const db = await this.database.db();
    await db.clear('prompts');
    await this.load();
  }

  async removeExamples(): Promise<void> {
    const db = await this.database.db();
    const all = await db.getAll('prompts');
    const tx = db.transaction('prompts', 'readwrite');
    await Promise.all(all.filter((prompt) => prompt.example).map((prompt) => tx.store.delete(prompt.id)));
    await tx.done;
    await this.load();
  }
}

function sortByUpdatedDesc(prompts: Prompt[]): Prompt[] {
  return [...prompts].sort((a, b) => b.updatedAt - a.updatedAt);
}
