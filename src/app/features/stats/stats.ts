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

  protected readonly verdictRows = computed(() => {
    const counts = this.stats().verdictCounts;
    return [
      { key: 'stats.verdict.a' as const, count: counts.a },
      { key: 'stats.verdict.b' as const, count: counts.b },
      { key: 'stats.verdict.tie' as const, count: counts.tie },
      { key: 'stats.verdict.none' as const, count: counts.none },
    ];
  });

  protected readonly maxAverage = computed(() => {
    const values = this.stats().criteria.flatMap((criterion) => [
      criterion.averageA ?? 0,
      criterion.averageB ?? 0,
    ]);
    return Math.max(1, ...values);
  });

  async ngOnInit(): Promise<void> {
    await Promise.all([
      this.evaluationStore.load(),
      this.rubricStore.ensureDefault(this.i18n.currentLocale()),
    ]);
  }

  protected barWidth(value: number | null): string {
    if (value === null) {
      return '0%';
    }
    return `${Math.round((value / this.maxAverage()) * 100)}%`;
  }

  protected verdictWidth(count: number): string {
    const total = this.stats().total;
    return total === 0 ? '0%' : `${Math.round((count / total) * 100)}%`;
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
