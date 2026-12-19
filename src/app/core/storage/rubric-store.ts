import { Injectable, inject, signal } from '@angular/core';
import { Rubric, createDefaultRubric } from '../../models/rubric';
import { DatabaseService } from './database';

@Injectable({ providedIn: 'root' })
export class RubricStore {
  private readonly database = inject(DatabaseService);
  private readonly items = signal<Rubric[]>([]);

  readonly rubrics = this.items.asReadonly();

  async load(): Promise<void> {
    const db = await this.database.db();
    const all = await db.getAll('rubrics');
    this.items.set(sortByUpdatedDesc(all));
  }

  async get(id: string): Promise<Rubric | undefined> {
    const db = await this.database.db();
    return db.get('rubrics', id);
  }

  async save(rubric: Rubric): Promise<Rubric> {
    const db = await this.database.db();
    const next: Rubric = { ...rubric, updatedAt: Date.now() };
    await db.put('rubrics', next);
    await this.load();
    return next;
  }

  async remove(id: string): Promise<void> {
    const db = await this.database.db();
    await db.delete('rubrics', id);
    await this.load();
  }

  async clear(): Promise<void> {
    const db = await this.database.db();
    await db.clear('rubrics');
    await this.load();
  }

  /** Adds the default rubric when the store is empty. Safe to call repeatedly. */
  async ensureSeed(): Promise<void> {
    const db = await this.database.db();
    if ((await db.count('rubrics')) === 0) {
      await db.put('rubrics', createDefaultRubric());
    }
    await this.load();
  }
}

function sortByUpdatedDesc(rubrics: Rubric[]): Rubric[] {
  return [...rubrics].sort((a, b) => b.updatedAt - a.updatedAt);
}
