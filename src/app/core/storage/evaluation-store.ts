import { Injectable, inject, signal } from '@angular/core';
import { Evaluation } from '../../models/evaluation';
import { DatabaseService } from './database';

@Injectable({ providedIn: 'root' })
export class EvaluationStore {
  private readonly database = inject(DatabaseService);
  private readonly items = signal<Evaluation[]>([]);

  readonly evaluations = this.items.asReadonly();

  async load(): Promise<void> {
    const db = await this.database.db();
    const all = await db.getAll('evaluations');
    this.items.set(sortByUpdatedDesc(all));
  }

  async get(id: string): Promise<Evaluation | undefined> {
    const db = await this.database.db();
    return db.get('evaluations', id);
  }

  async save(evaluation: Evaluation): Promise<Evaluation> {
    const db = await this.database.db();
    const next: Evaluation = { ...evaluation, updatedAt: Date.now() };
    await db.put('evaluations', next);
    await this.load();
    return next;
  }

  /** Stores many evaluations in a single transaction, used by sample data and batch runs. */
  async saveMany(evaluations: Evaluation[]): Promise<void> {
    const db = await this.database.db();
    const tx = db.transaction('evaluations', 'readwrite');
    await Promise.all(evaluations.map((evaluation) => tx.store.put(evaluation)));
    await tx.done;
    await this.load();
  }

  async remove(id: string): Promise<void> {
    const db = await this.database.db();
    await db.delete('evaluations', id);
    await this.load();
  }

  async clear(): Promise<void> {
    const db = await this.database.db();
    await db.clear('evaluations');
    await this.load();
  }

  async removeExamples(): Promise<void> {
    const db = await this.database.db();
    const all = await db.getAll('evaluations');
    const tx = db.transaction('evaluations', 'readwrite');
    await Promise.all(all.filter((item) => item.example).map((item) => tx.store.delete(item.id)));
    await tx.done;
    await this.load();
  }
}

function sortByUpdatedDesc(evaluations: Evaluation[]): Evaluation[] {
  return [...evaluations].sort((a, b) => b.updatedAt - a.updatedAt);
}
