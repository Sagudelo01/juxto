import { Injectable, computed, inject } from '@angular/core';
import { Locale } from '../i18n/translations';
import { CriterionScore, Verdict, createEvaluation, createResponse } from '../../models/evaluation';
import { createPrompt } from '../../models/prompt';
import { BUILTIN_RUBRIC_ID, Rubric } from '../../models/rubric';
import { EvaluationStore } from '../storage/evaluation-store';
import { PromptStore } from '../storage/prompt-store';
import { RubricStore } from '../storage/rubric-store';

interface SamplePrompt {
  title: string;
  text: string;
  tags: string[];
}

const SAMPLE_PROMPTS: Record<Locale, SamplePrompt[]> = {
  en: [
    {
      title: 'Deduplicate a list',
      text: 'Write a Python function that removes duplicates from a list while preserving order.',
      tags: ['coding'],
    },
    {
      title: 'Summarize a paragraph',
      text: 'Summarize the following paragraph in two clear sentences.',
      tags: ['summarization'],
    },
    {
      title: 'Deadline extension email',
      text: 'Draft a short, polite email asking for a two-day extension on a report.',
      tags: ['writing'],
    },
    {
      title: 'Sentiment classification',
      text: 'Classify the sentiment of: "I love the design but the price is steep."',
      tags: ['classification'],
    },
    {
      title: 'Explain a concept',
      text: 'Explain what a hash map is and when to use one, for a junior developer.',
      tags: ['explanation'],
    },
    {
      title: 'Translate a sentence',
      text: 'Translate to Spanish: "The meeting was moved to Friday afternoon."',
      tags: ['translation'],
    },
  ],
  es: [
    {
      title: 'Quitar duplicados de una lista',
      text: 'Escribe una función en Python que elimine duplicados de una lista conservando el orden.',
      tags: ['código'],
    },
    {
      title: 'Resumir un párrafo',
      text: 'Resume el siguiente párrafo en dos frases claras.',
      tags: ['resumen'],
    },
    {
      title: 'Correo para ampliar un plazo',
      text: 'Redacta un correo breve y cortés pidiendo dos días más para un informe.',
      tags: ['redacción'],
    },
    {
      title: 'Clasificación de sentimiento',
      text: 'Clasifica el sentimiento de: "Me encanta el diseño pero el precio es alto."',
      tags: ['clasificación'],
    },
    {
      title: 'Explicar un concepto',
      text: 'Explica qué es un hash map y cuándo usarlo, para una persona junior.',
      tags: ['explicación'],
    },
    {
      title: 'Traducir una frase',
      text: 'Traduce al inglés: "La reunión se movió al viernes por la tarde."',
      tags: ['traducción'],
    },
  ],
};

interface EvalSpec {
  prompt: number;
  a: [number, number, number, number];
  b: [number, number, number, number];
  verdict: Verdict;
}

// Hand-tuned so the stats look realistic: model A wins more often on accuracy
// and helpfulness, model B edges ahead on style.
const EVAL_SPECS: EvalSpec[] = [
  { prompt: 0, a: [5, 5, 5, 4], b: [3, 4, 5, 4], verdict: 'a' },
  { prompt: 1, a: [4, 4, 5, 3], b: [4, 5, 5, 5], verdict: 'b' },
  { prompt: 2, a: [4, 5, 5, 4], b: [4, 4, 5, 5], verdict: 'tie' },
  { prompt: 3, a: [5, 4, 5, 4], b: [3, 3, 5, 4], verdict: 'a' },
  { prompt: 4, a: [5, 5, 5, 3], b: [4, 4, 5, 5], verdict: 'a' },
  { prompt: 5, a: [3, 4, 5, 4], b: [5, 4, 5, 5], verdict: 'b' },
  { prompt: 0, a: [4, 5, 5, 4], b: [4, 4, 5, 4], verdict: 'tie' },
  { prompt: 2, a: [5, 5, 5, 3], b: [3, 4, 5, 5], verdict: 'a' },
  { prompt: 4, a: [4, 3, 5, 3], b: [5, 5, 5, 5], verdict: 'b' },
  { prompt: 1, a: [5, 4, 5, 4], b: [4, 4, 5, 4], verdict: 'a' },
];

@Injectable({ providedIn: 'root' })
export class SampleDataService {
  private readonly rubricStore = inject(RubricStore);
  private readonly promptStore = inject(PromptStore);
  private readonly evaluationStore = inject(EvaluationStore);

  readonly hasExamples = computed(
    () =>
      this.promptStore.prompts().some((prompt) => prompt.example) ||
      this.evaluationStore.evaluations().some((evaluation) => evaluation.example),
  );

  /** Seeds clearly-marked sample prompts and evaluations. Replaces any prior samples. */
  async load(locale: Locale): Promise<void> {
    await this.rubricStore.ensureDefault(locale);
    const rubric =
      this.rubricStore.rubrics().find((item) => item.id === BUILTIN_RUBRIC_ID) ??
      this.rubricStore.rubrics()[0];

    await this.clear();

    const prompts = SAMPLE_PROMPTS[locale].map((prompt) =>
      createPrompt({ ...prompt, example: true }),
    );
    await this.promptStore.saveMany(prompts);

    const evaluations = EVAL_SPECS.map((spec, index) =>
      this.buildEvaluation(spec, index, rubric, prompts[spec.prompt]?.text ?? ''),
    );
    await this.evaluationStore.saveMany(evaluations);
  }

  async clear(): Promise<void> {
    await this.promptStore.removeExamples();
    await this.evaluationStore.removeExamples();
  }

  private buildEvaluation(spec: EvalSpec, index: number, rubric: Rubric | undefined, promptText: string) {
    const criteria = rubric?.criteria ?? [];
    const scores: CriterionScore[] = criteria.map((criterion, criterionIndex) => ({
      criterionId: criterion.id,
      scoreA: spec.a[criterionIndex] ?? null,
      scoreB: spec.b[criterionIndex] ?? null,
    }));
    const dayMs = 24 * 60 * 60 * 1000;
    const createdAt = Date.now() - (EVAL_SPECS.length - index) * dayMs;
    return createEvaluation({
      example: true,
      promptText,
      rubricId: rubric?.id ?? null,
      verdict: spec.verdict,
      createdAt,
      updatedAt: createdAt,
      responseA: createResponse({ modelLabel: 'model-a', source: 'mock', latencyMs: 900 + index * 35 }),
      responseB: createResponse({ modelLabel: 'model-b', source: 'mock', latencyMs: 1100 + index * 28 }),
      scores,
    });
  }
}
