import { Injectable, signal } from '@angular/core';
import { Locale, TranslationKey, dictionaries, en } from './translations';

const STORAGE_KEY = 'juxto.locale';

function readStoredLocale(): Locale {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    if (value === 'en' || value === 'es') {
      return value;
    }
  } catch {
    // Storage unavailable; fall through to the browser language.
  }
  return navigator.language?.startsWith('es') ? 'es' : 'en';
}

@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly locale = signal<Locale>(readStoredLocale());

  readonly currentLocale = this.locale.asReadonly();

  constructor() {
    this.applyDocumentLang(this.locale());
  }

  setLocale(locale: Locale): void {
    this.locale.set(locale);
    this.applyDocumentLang(locale);
    try {
      localStorage.setItem(STORAGE_KEY, locale);
    } catch {
      // Ignore storage failures; the selection still applies in memory.
    }
  }

  toggle(): void {
    this.setLocale(this.locale() === 'en' ? 'es' : 'en');
  }

  /** Reads the locale signal, so templates that call it update on language change. */
  t(key: TranslationKey, params?: Record<string, string | number>): string {
    const dictionary = dictionaries[this.locale()];
    let text = dictionary[key] ?? en[key];
    if (params) {
      for (const [name, value] of Object.entries(params)) {
        text = text.replaceAll(`{${name}}`, String(value));
      }
    }
    return text;
  }

  private applyDocumentLang(locale: Locale): void {
    document.documentElement.setAttribute('lang', locale);
  }
}
