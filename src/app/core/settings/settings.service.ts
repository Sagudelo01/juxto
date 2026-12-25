import { Injectable, signal } from '@angular/core';

export type ProviderKind = 'mock' | 'openai';

export interface ModelSettings {
  provider: ProviderKind;
  /** OpenAI-compatible base URL, e.g. https://api.openai.com/v1 or http://localhost:11434/v1 */
  baseUrl: string;
  apiKey: string;
  model: string;
  temperature: number;
  requestsPerMinute: number;
  maxConcurrentRequests: number;
  /** Hide model names and shuffle A/B while judging, revealing on save. */
  blindMode: boolean;
}

export const DEFAULT_SETTINGS: ModelSettings = {
  provider: 'mock',
  baseUrl: 'https://api.openai.com/v1',
  apiKey: '',
  model: 'gpt-4o-mini',
  temperature: 0.7,
  requestsPerMinute: 20,
  maxConcurrentRequests: 2,
  blindMode: true,
};

const STORAGE_KEY = 'juxto.settings';

function readStored(): ModelSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return DEFAULT_SETTINGS;
    }
    const parsed = JSON.parse(raw) as Partial<ModelSettings>;
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly state = signal<ModelSettings>(readStored());

  readonly settings = this.state.asReadonly();

  update(patch: Partial<ModelSettings>): void {
    const next = { ...this.state(), ...patch };
    this.state.set(next);
    this.persist(next);
  }

  reset(): void {
    this.state.set(DEFAULT_SETTINGS);
    this.persist(DEFAULT_SETTINGS);
  }

  private persist(settings: ModelSettings): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Storage may be unavailable (private mode); settings still work in memory.
    }
  }
}
