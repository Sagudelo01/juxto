import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { PopDirective } from '../../core/animation/pop.directive';
import { StaggerDirective } from '../../core/animation/stagger.directive';
import { I18nService } from '../../core/i18n/i18n.service';
import { downloadText } from '../../core/export/download';
import { toCsv, toJsonl, toReport } from '../../core/export/export';
import { computeStats } from '../../core/stats/stats';
import { SampleDataService } from '../../core/sample/sample-data.service';
import { EvaluationStore } from '../../core/storage/evaluation-store';
import { RubricStore } from '../../core/storage/rubric-store';

@Component({
  selector: 'app-stats',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StaggerDirective, PopDirective],
  templateUrl: './stats.html',
  styleUrl: './stats.css',
})
export class Stats implements OnInit {
  private readonly evaluationStore = inject(EvaluationStore);
  private readonly rubricStore = inject(RubricStore);
  private readonly sample = inject(SampleDataService);
  protected readonly i18n = inject(I18nService);

  protected readonly hasExamples = this.sample.hasExamples;

  protected readonly stats = computed(() =>
    computeStats(this.evaluationStore.evaluations(), this.rubricStore.rubrics()),
  );

  async ngOnInit(): Promise<void> {
    await Promise.all([
      this.evaluationStore.load(),
      this.rubricStore.ensureDefault(this.i18n.currentLocale()),
    ]);
  }

  protected pct(rate: number): string {
    return `${Math.round(rate * 100)}%`;
  }

  protected format(value: number | null): string {
    return value === null ? '—' : value.toFixed(2);
  }

  protected exportJsonl(): void {
    downloadText(
      'juxto-evaluations.jsonl',
      toJsonl(this.evaluationStore.evaluations()),
      'application/x-ndjson',
    );
  }

  protected exportCsv(): void {
    downloadText('juxto-evaluations.csv', toCsv(this.evaluationStore.evaluations()), 'text/csv');
  }

  protected async removeExamples(): Promise<void> {
    await this.sample.clear();
  }

  protected exportReport(): void {
    downloadText(
      'juxto-report.md',
      toReport(this.evaluationStore.evaluations(), this.rubricStore.rubrics()),
      'text/markdown',
    );
  }
}
