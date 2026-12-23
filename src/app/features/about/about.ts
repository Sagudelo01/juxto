import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { I18nService } from '../../core/i18n/i18n.service';

@Component({
  selector: 'app-about',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page about">
      <h1>{{ i18n.t('about.title') }}</h1>
      <p>{{ i18n.t('about.body') }}</p>
      <p class="muted">{{ i18n.t('about.privacy') }}</p>
      <p>
        <a href="https://github.com/Sagudelo01/juxto" target="_blank" rel="noopener noreferrer">
          {{ i18n.t('about.repo') }}
        </a>
      </p>
    </section>
  `,
})
export class About {
  protected readonly i18n = inject(I18nService);
}
