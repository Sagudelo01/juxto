import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { PopDirective } from '../../core/animation/pop.directive';
import { StaggerDirective } from '../../core/animation/stagger.directive';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslationKey } from '../../core/i18n/translations';
import { SampleDataService } from '../../core/sample/sample-data.service';

@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, StaggerDirective, PopDirective],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  private readonly sample = inject(SampleDataService);
  private readonly router = inject(Router);
  protected readonly i18n = inject(I18nService);

  protected readonly loading = signal(false);

  protected readonly steps: { n: number; title: TranslationKey; body: TranslationKey }[] = [
    { n: 1, title: 'home.step1.title', body: 'home.step1.body' },
    { n: 2, title: 'home.step2.title', body: 'home.step2.body' },
    { n: 3, title: 'home.step3.title', body: 'home.step3.body' },
  ];

  protected async tryExample(): Promise<void> {
    if (this.loading()) {
      return;
    }
    this.loading.set(true);
    try {
      await this.sample.load(this.i18n.currentLocale());
      await this.router.navigate(['/stats']);
    } finally {
      this.loading.set(false);
    }
  }
}
