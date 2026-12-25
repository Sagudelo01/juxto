import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { StaggerDirective } from '../../core/animation/stagger.directive';
import { I18nService } from '../../core/i18n/i18n.service';
import { ImportResult, promptsFromCsv, promptsFromJson } from '../../core/import/prompt-import';
import { SampleDataService } from '../../core/sample/sample-data.service';
import { PromptStore } from '../../core/storage/prompt-store';

type Format = 'json' | 'csv';

interface ImportSummary {
  imported: number;
  skipped: number;
}

@Component({
  selector: 'app-prompts',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StaggerDirective],
  templateUrl: './prompts.html',
  styleUrl: './prompts.css',
})
export class Prompts implements OnInit {
  private readonly store = inject(PromptStore);
  private readonly sample = inject(SampleDataService);
  protected readonly i18n = inject(I18nService);

  protected readonly prompts = this.store.prompts;
  protected readonly hasExamples = this.sample.hasExamples;
  protected readonly format = signal<Format>('json');
  protected readonly pasteText = signal('');
  protected readonly summary = signal<ImportSummary | null>(null);

  async ngOnInit(): Promise<void> {
    await this.store.load();
  }

  protected setFormat(value: string): void {
    this.format.set(value === 'csv' ? 'csv' : 'json');
  }

  protected setPaste(value: string): void {
    this.pasteText.set(value);
  }

  protected async onFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }
    const text = await file.text();
    const result = file.name.toLowerCase().endsWith('.csv')
      ? promptsFromCsv(text)
      : promptsFromJson(text);
    await this.applyResult(result);
    input.value = '';
  }

  protected async importPaste(): Promise<void> {
    const text = this.pasteText().trim();
    if (text.length === 0) {
      return;
    }
    const result = this.format() === 'csv' ? promptsFromCsv(text) : promptsFromJson(text);
    await this.applyResult(result);
  }

  protected async remove(id: string): Promise<void> {
    await this.store.remove(id);
  }

  protected async clearAll(): Promise<void> {
    await this.store.clear();
    this.summary.set(null);
  }

  protected async removeExamples(): Promise<void> {
    await this.sample.clear();
  }

  private async applyResult(result: ImportResult): Promise<void> {
    if (result.prompts.length > 0) {
      await this.store.saveMany(result.prompts);
    }
    this.summary.set({ imported: result.prompts.length, skipped: result.errors.length });
  }
}
