import { Injectable, effect, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRouteSnapshot, RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { I18nService } from './i18n.service';
import { TranslationKey } from './translations';

const BASE = 'Juxto';

/** Sets the document title from a route's `data.titleKey`, re-localizing on language change. */
@Injectable()
export class LocalizedTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly i18n = inject(I18nService);
  private currentKey: TranslationKey | null = null;

  constructor() {
    super();
    effect(() => {
      this.i18n.currentLocale();
      this.apply();
    });
  }

  override updateTitle(snapshot: RouterStateSnapshot): void {
    this.currentKey = resolveTitleKey(snapshot.root);
    this.apply();
  }

  private apply(): void {
    this.title.setTitle(this.currentKey ? `${BASE} · ${this.i18n.t(this.currentKey)}` : BASE);
  }
}

function resolveTitleKey(route: ActivatedRouteSnapshot): TranslationKey | null {
  let deepest: ActivatedRouteSnapshot | null = route;
  while (deepest.firstChild) {
    deepest = deepest.firstChild;
  }
  const key = deepest.data['titleKey'];
  return typeof key === 'string' ? (key as TranslationKey) : null;
}
