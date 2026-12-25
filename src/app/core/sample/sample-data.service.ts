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

const MODEL_NIMBUS = 'Nimbus (demo)';
const MODEL_COMET = 'Comet (demo)';

interface EvalSpec {
  prompt: number;
  nimbus: [number, number, number, number];
  comet: [number, number, number, number];
  winner: 'nimbus' | 'comet' | 'tie';
}

// Hand-tuned so the demo tells a clear story: Nimbus is stronger on accuracy and
// helpfulness, Comet edges ahead on style. The A/B placement is shuffled per row
// (see buildEvaluation) to exercise grouping by model rather than by position.
const EVAL_SPECS: EvalSpec[] = [
  { prompt: 0, nimbus: [5, 5, 5, 4], comet: [3, 4, 5, 4], winner: 'nimbus' },
  { prompt: 1, nimbus: [4, 4, 5, 3], comet: [4, 5, 5, 5], winner: 'comet' },
  { prompt: 2, nimbus: [4, 5, 5, 4], comet: [4, 4, 5, 5], winner: 'tie' },
  { prompt: 3, nimbus: [5, 4, 5, 4], comet: [3, 3, 5, 4], winner: 'nimbus' },
  { prompt: 4, nimbus: [5, 5, 5, 3], comet: [4, 4, 5, 5], winner: 'nimbus' },
  { prompt: 5, nimbus: [3, 4, 5, 4], comet: [5, 4, 5, 5], winner: 'comet' },
  { prompt: 0, nimbus: [4, 5, 5, 4], comet: [4, 4, 5, 4], winner: 'tie' },
  { prompt: 2, nimbus: [5, 5, 5, 3], comet: [3, 4, 5, 5], winner: 'nimbus' },
  { prompt: 4, nimbus: [4, 3, 5, 3], comet: [5, 5, 5, 5], winner: 'comet' },
  { prompt: 1, nimbus: [5, 4, 5, 4], comet: [4, 4, 5, 4], winner: 'nimbus' },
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
    // Alternate which model sits on side A so positions are genuinely mixed.
    const nimbusOnA = index % 2 === 0;
    const aScores = nimbusOnA ? spec.nimbus : spec.comet;
    const bScores = nimbusOnA ? spec.comet : spec.nimbus;
    const verdict: Verdict =
      spec.winner === 'tie' ? 'tie' : (spec.winner === 'nimbus') === nimbusOnA ? 'a' : 'b';

    const scores: CriterionScore[] = criteria.map((criterion, criterionIndex) => ({
      criterionId: criterion.id,
      scoreA: aScores[criterionIndex] ?? null,
      scoreB: bScores[criterionIndex] ?? null,
    }));
    const dayMs = 24 * 60 * 60 * 1000;
    const createdAt = Date.now() - (EVAL_SPECS.length - index) * dayMs;
    return createEvaluation({
      example: true,
      promptText,
      rubricId: rubric?.id ?? null,
      verdict,
      createdAt,
      updatedAt: createdAt,
      responseA: createResponse({
        modelLabel: nimbusOnA ? MODEL_NIMBUS : MODEL_COMET,
        source: 'mock',
        latencyMs: 900 + index * 35,
      }),
      responseB: createResponse({
        modelLabel: nimbusOnA ? MODEL_COMET : MODEL_NIMBUS,
        source: 'mock',
        latencyMs: 1100 + index * 28,
      }),
      scores,
    });
  }
}
