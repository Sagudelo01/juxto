import { Injectable } from '@angular/core';
import { DBSchema, IDBPDatabase, openDB } from 'idb';
import { Evaluation } from '../../models/evaluation';
import { Prompt } from '../../models/prompt';
import { Rubric } from '../../models/rubric';

export const DB_NAME = 'juxto';
export const DB_VERSION = 1;

export interface JuxtoDBSchema extends DBSchema {
  rubrics: { key: string; value: Rubric; indexes: { byUpdatedAt: number } };
  prompts: { key: string; value: Prompt; indexes: { byUpdatedAt: number } };
  evaluations: { key: string; value: Evaluation; indexes: { byUpdatedAt: number } };
}

export type JuxtoDB = IDBPDatabase<JuxtoDBSchema>;

export function openJuxtoDb(name: string = DB_NAME): Promise<JuxtoDB> {
  return openDB<JuxtoDBSchema>(name, DB_VERSION, {
    upgrade(db) {
      for (const store of ['rubrics', 'prompts', 'evaluations'] as const) {
        if (!db.objectStoreNames.contains(store)) {
          const objectStore = db.createObjectStore(store, { keyPath: 'id' });
          objectStore.createIndex('byUpdatedAt', 'updatedAt');
        }
      }
    },
  });
}

/**
 * Opens the IndexedDB database once and hands the same connection to every
 * store. The connection is created lazily so nothing touches IndexedDB until a
 * store is actually used.
 */
@Injectable({ providedIn: 'root' })
export class DatabaseService {
  private connection: Promise<JuxtoDB> | null = null;

  db(): Promise<JuxtoDB> {
    if (!this.connection) {
      this.connection = openJuxtoDb();
    }
    return this.connection;
  }
}
