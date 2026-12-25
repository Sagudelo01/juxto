import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { I18nService } from './core/i18n/i18n.service';
import { TranslationKey } from './core/i18n/translations';
import { MigrationService } from './core/migration/migration.service';
import { RubricStore } from './core/storage/rubric-store';
import { Background } from './shared/background/background';

type Theme = 'light' | 'dark';

const THEME_KEY = 'juxto.theme';

function readStoredTheme(): Theme | null {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

function initialTheme(): Theme {
  const stored = readStoredTheme();
  if (stored) {
    return stored;
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Background],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly i18n = inject(I18nService);
  protected readonly title = signal('Juxto');
  protected readonly theme = signal<Theme>(initialTheme());

  protected readonly links: { path: string; key: TranslationKey }[] = [
    { path: '/', key: 'nav.home' },
    { path: '/evaluate', key: 'nav.evaluate' },
    { path: '/rubrics', key: 'nav.rubrics' },
    { path: '/prompts', key: 'nav.prompts' },
    { path: '/stats', key: 'nav.stats' },
    { path: '/settings', key: 'nav.settings' },
    { path: '/about', key: 'nav.about' },
  ];

  private readonly rubricStore = inject(RubricStore);
  private readonly migration = inject(MigrationService);

  constructor() {
    this.applyTheme(this.theme());
    // Migrate any legacy default rubric, then keep the built-in rubric in the
    // current language; user rubrics are untouched.
    effect(() => {
      const locale = this.i18n.currentLocale();
      void this.initData(locale);
    });
  }

  private async initData(locale: 'en' | 'es'): Promise<void> {
    await this.migration.run();
    await this.rubricStore.ensureDefault(locale);
  }

  protected toggleTheme(): void {
    const next: Theme = this.theme() === 'light' ? 'dark' : 'light';
    this.theme.set(next);
    this.applyTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Storage may be unavailable (private mode); the in-memory signal still works.
    }
  }

  private applyTheme(theme: Theme): void {
    document.documentElement.setAttribute('data-theme', theme);
  }
}
