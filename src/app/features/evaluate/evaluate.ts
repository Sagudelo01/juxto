import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { PopDirective } from '../../core/animation/pop.directive';
import { StaggerDirective } from '../../core/animation/stagger.directive';
import { I18nService } from '../../core/i18n/i18n.service';
import { EvaluationStore } from '../../core/storage/evaluation-store';
import { RubricStore } from '../../core/storage/rubric-store';
import { ModelService } from '../../core/model/model.service';
import { SettingsService } from '../../core/settings/settings.service';
import { CriterionScore, Side, Verdict, createEvaluation, createResponse } from '../../models/evaluation';

interface SideState {
  text: string;
  modelLabel: string;
  streaming: boolean;
}

type ScoreMap = Record<string, { a: number | null; b: number | null }>;
type SaveStatus = '' | 'saved' | 'needsResponses';

function emptySide(): SideState {
  return { text: '', modelLabel: '', streaming: false };
}

@Component({
  selector: 'app-evaluate',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StaggerDirective, PopDirective],
  templateUrl: './evaluate.html',
  styleUrl: './evaluate.css',
})
export class Evaluate implements OnInit {
  private readonly rubricStore = inject(RubricStore);
  private readonly evaluationStore = inject(EvaluationStore);
  private readonly models = inject(ModelService);
  private readonly settings = inject(SettingsService);
  protected readonly i18n = inject(I18nService);

  protected readonly sides: { id: Side; label: string }[] = [
    { id: 'a', label: 'A' },
    { id: 'b', label: 'B' },
  ];
  protected readonly verdicts: {
    value: Exclude<Verdict, null>;
    key: 'evaluate.verdict.a' | 'evaluate.verdict.tie' | 'evaluate.verdict.b';
  }[] = [
    { value: 'a', key: 'evaluate.verdict.a' },
    { value: 'tie', key: 'evaluate.verdict.tie' },
    { value: 'b', key: 'evaluate.verdict.b' },
  ];

  protected readonly rubrics = this.rubricStore.rubrics;
  protected readonly promptText = signal('');
  protected readonly selectedRubricId = signal<string | null>(null);
  protected readonly selectedRubric = computed(
    () => this.rubrics().find((rubric) => rubric.id === this.selectedRubricId()) ?? null,
  );

  protected readonly responseA = signal<SideState>(emptySide());
  protected readonly responseB = signal<SideState>(emptySide());
  protected readonly scores = signal<ScoreMap>({});
  protected readonly justification = signal('');
  protected readonly verdict = signal<Verdict>(null);
  protected readonly status = signal<SaveStatus>('');

  private readonly subscriptions: Record<Side, Subscription | null> = { a: null, b: null };
  private readonly controllers: Record<Side, AbortController | null> = { a: null, b: null };

  async ngOnInit(): Promise<void> {
    await this.rubricStore.ensureDefault(this.i18n.currentLocale());
    const first = this.rubrics()[0];
    if (first) {
      this.selectedRubricId.set(first.id);
    }
    const defaultModel = this.settings.settings().model;
    this.responseA.update((side) => ({ ...side, modelLabel: defaultModel }));
    this.responseB.update((side) => ({ ...side, modelLabel: defaultModel }));
  }

  protected sideSignal(side: Side) {
    return side === 'a' ? this.responseA : this.responseB;
  }

  protected setPrompt(value: string): void {
    this.promptText.set(value);
  }

  protected selectRubric(id: string): void {
    this.selectedRubricId.set(id);
    this.scores.set({});
  }

  protected setModelLabel(side: Side, value: string): void {
    this.sideSignal(side).update((state) => ({ ...state, modelLabel: value }));
  }

  protected setResponseText(side: Side, value: string): void {
    this.sideSignal(side).update((state) => ({ ...state, text: value }));
  }

  protected range(criterion: { min: number; max: number }): number[] {
    const values: number[] = [];
    for (let value = criterion.min; value <= criterion.max; value += 1) {
      values.push(value);
    }
    return values;
  }

  protected scoreFor(criterionId: string, side: Side): number | null {
    return this.scores()[criterionId]?.[side] ?? null;
  }

  protected isScore(criterionId: string, side: Side, value: number): boolean {
    return this.scoreFor(criterionId, side) === value;
  }

  /** Clicking the selected value again clears it. */
  protected setScoreValue(criterionId: string, side: Side, value: number): void {
    const next = this.scoreFor(criterionId, side) === value ? null : value;
    this.scores.update((current) => {
      const existing = current[criterionId] ?? { a: null, b: null };
      return { ...current, [criterionId]: { ...existing, [side]: next } };
    });
  }

  protected setJustification(value: string): void {
    this.justification.set(value);
  }

  protected setVerdict(value: Verdict): void {
    this.verdict.set(value);
  }

  protected generate(side: Side): void {
    const prompt = this.promptText().trim();
    if (prompt.length === 0) {
      return;
    }
    this.cancel(side);

    const model = this.sideSignal(side)().modelLabel || this.settings.settings().model;
    this.sideSignal(side).set({ text: '', modelLabel: model, streaming: true });

    const controller = new AbortController();
    this.controllers[side] = controller;
    this.subscriptions[side] = this.models
      .stream({ model, messages: [{ role: 'user', content: prompt }] }, controller.signal)
      .subscribe({
        next: (chunk) =>
          this.sideSignal(side).update((state) => ({ ...state, text: state.text + chunk.delta })),
        error: () => this.sideSignal(side).update((state) => ({ ...state, streaming: false })),
        complete: () => this.sideSignal(side).update((state) => ({ ...state, streaming: false })),
      });
  }

  protected stop(side: Side): void {
    this.cancel(side);
    this.sideSignal(side).update((state) => ({ ...state, streaming: false }));
  }

  protected async save(): Promise<void> {
    const a = this.responseA();
    const b = this.responseB();
    if (a.text.trim().length === 0 || b.text.trim().length === 0) {
      this.status.set('needsResponses');
      return;
    }
    const rubric = this.selectedRubric();
    const source = this.settings.settings().provider === 'mock' ? 'mock' : 'api';
    const scores: CriterionScore[] = (rubric?.criteria ?? []).map((criterion) => ({
      criterionId: criterion.id,
      scoreA: this.scoreFor(criterion.id, 'a'),
      scoreB: this.scoreFor(criterion.id, 'b'),
    }));

    await this.evaluationStore.save(
      createEvaluation({
        promptText: this.promptText(),
        rubricId: rubric?.id ?? null,
        responseA: createResponse({ text: a.text, modelLabel: a.modelLabel, source }),
        responseB: createResponse({ text: b.text, modelLabel: b.modelLabel, source }),
        scores,
        justification: this.justification(),
        verdict: this.verdict(),
      }),
    );
    this.status.set('saved');
  }

  protected clear(): void {
    this.cancel('a');
    this.cancel('b');
    const model = this.settings.settings().model;
    this.responseA.set({ ...emptySide(), modelLabel: model });
    this.responseB.set({ ...emptySide(), modelLabel: model });
    this.promptText.set('');
    this.scores.set({});
    this.justification.set('');
    this.verdict.set(null);
    this.status.set('');
  }

  private cancel(side: Side): void {
    this.subscriptions[side]?.unsubscribe();
    this.subscriptions[side] = null;
    this.controllers[side]?.abort();
    this.controllers[side] = null;
  }
}
