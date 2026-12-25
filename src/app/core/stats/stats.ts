import { Evaluation, Side } from '../../models/evaluation';
import { Rubric } from '../../models/rubric';

export interface ModelSummary {
  model: string;
  /** Comparisons this model took part in. */
  evaluations: number;
  wins: number;
  losses: number;
  ties: number;
  /** wins / evaluations, in [0, 1]. */
  winRate: number;
  overallAverage: number | null;
}

export interface CriterionAverageByModel {
  criterionId: string;
  label: string;
  perModel: Record<string, number | null>;
}

export interface EvaluationStats {
  total: number;
  decided: number;
  ties: number;
  noVerdict: number;
  models: ModelSummary[];
  criteria: CriterionAverageByModel[];
}

const UNKNOWN_MODEL = '(unknown)';

function mean(sum: number, count: number): number | null {
  return count === 0 ? null : sum / count;
}

/** Mean of the non-null scores a side received in one evaluation. */
export function averageScore(evaluation: Evaluation, side: Side): number | null {
  let sum = 0;
  let count = 0;
  for (const score of evaluation.scores) {
    const value = side === 'a' ? score.scoreA : score.scoreB;
    if (value !== null) {
      sum += value;
      count += 1;
    }
  }
  return mean(sum, count);
}

function criterionLabels(rubrics: Rubric[]): Map<string, string> {
  const labels = new Map<string, string>();
  for (const rubric of rubrics) {
    for (const criterion of rubric.criteria) {
      labels.set(criterion.id, criterion.name);
    }
  }
  return labels;
}

interface ModelAccumulator {
  evaluations: number;
  wins: number;
  losses: number;
  ties: number;
  scoreSum: number;
  scoreCount: number;
  criteria: Map<string, { sum: number; count: number }>;
}

function emptyModel(): ModelAccumulator {
  return {
    evaluations: 0,
    wins: 0,
    losses: 0,
    ties: 0,
    scoreSum: 0,
    scoreCount: 0,
    criteria: new Map(),
  };
}

/**
 * Aggregates evaluations by model name (not by the A/B position), so the
 * numbers stay correct even when answers are shown in a shuffled or blind order.
 */
export function computeStats(evaluations: Evaluation[], rubrics: Rubric[]): EvaluationStats {
  const labels = criterionLabels(rubrics);
  const models = new Map<string, ModelAccumulator>();
  const criterionOrder: string[] = [];
  let decided = 0;
  let ties = 0;
  let noVerdict = 0;

  const modelOf = (label: string): ModelAccumulator => {
    const key = label.trim().length > 0 ? label.trim() : UNKNOWN_MODEL;
    let accumulator = models.get(key);
    if (!accumulator) {
      accumulator = emptyModel();
      models.set(key, accumulator);
    }
    return accumulator;
  };

  for (const evaluation of evaluations) {
    const modelA = modelOf(evaluation.responseA.modelLabel);
    const modelB = modelOf(evaluation.responseB.modelLabel);
    modelA.evaluations += 1;
    modelB.evaluations += 1;

    switch (evaluation.verdict) {
      case 'a':
        modelA.wins += 1;
        modelB.losses += 1;
        decided += 1;
        break;
      case 'b':
        modelB.wins += 1;
        modelA.losses += 1;
        decided += 1;
        break;
      case 'tie':
        modelA.ties += 1;
        modelB.ties += 1;
        ties += 1;
        break;
      default:
        noVerdict += 1;
    }

    for (const score of evaluation.scores) {
      if (!criterionOrder.includes(score.criterionId)) {
        criterionOrder.push(score.criterionId);
      }
      accumulateScore(modelA, score.criterionId, score.scoreA);
      accumulateScore(modelB, score.criterionId, score.scoreB);
    }
  }

  const modelSummaries: ModelSummary[] = [...models.entries()]
    .map(([model, acc]) => ({
      model,
      evaluations: acc.evaluations,
      wins: acc.wins,
      losses: acc.losses,
      ties: acc.ties,
      winRate: acc.evaluations === 0 ? 0 : acc.wins / acc.evaluations,
      overallAverage: mean(acc.scoreSum, acc.scoreCount),
    }))
    .sort((a, b) => b.winRate - a.winRate || b.evaluations - a.evaluations || a.model.localeCompare(b.model));

  const criteria: CriterionAverageByModel[] = criterionOrder.map((criterionId) => {
    const perModel: Record<string, number | null> = {};
    for (const [model, acc] of models.entries()) {
      const entry = acc.criteria.get(criterionId);
      perModel[model] = entry ? mean(entry.sum, entry.count) : null;
    }
    return { criterionId, label: labels.get(criterionId) ?? criterionId, perModel };
  });

  return {
    total: evaluations.length,
    decided,
    ties,
    noVerdict,
    models: modelSummaries,
    criteria,
  };
}

function accumulateScore(model: ModelAccumulator, criterionId: string, value: number | null): void {
  if (value === null) {
    return;
  }
  model.scoreSum += value;
  model.scoreCount += 1;
  const entry = model.criteria.get(criterionId) ?? { sum: 0, count: 0 };
  entry.sum += value;
  entry.count += 1;
  model.criteria.set(criterionId, entry);
}
