import { Injectable, inject, signal } from '@angular/core';
import { Locale } from '../i18n/translations';
import { BUILTIN_RUBRIC_ID, Rubric, defaultRubric } from '../../models/rubric';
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

  /**
   * Ensures the built-in rubric exists and matches the given language. The
   * built-in rubric is created if missing and otherwise re-localized in place,
   * preserving its id and creation time. Once a user edits it (clearing the
   * `builtin` flag) it is left untouched. User-created rubrics are never changed.
   */
  async ensureDefault(locale: Locale): Promise<void> {
    const db = await this.database.db();
    const existing = await db.get('rubrics', BUILTIN_RUBRIC_ID);
    const localized = defaultRubric(locale);
    if (!existing) {
      await db.put('rubrics', localized);
    } else if (existing.builtin) {
      await db.put('rubrics', {
        ...localized,
        createdAt: existing.createdAt,
        updatedAt: Date.now(),
      });
    }
    await this.load();
  }
}

function sortByUpdatedDesc(rubrics: Rubric[]): Rubric[] {
  return [...rubrics].sort((a, b) => b.updatedAt - a.updatedAt);
}
