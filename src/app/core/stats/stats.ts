import { Evaluation, Side } from '../../models/evaluation';
import { Rubric } from '../../models/rubric';

export interface CriterionAverage {
  criterionId: string;
  label: string;
  averageA: number | null;
  averageB: number | null;
  count: number;
}

export interface EvaluationStats {
  total: number;
  verdictCounts: { a: number; b: number; tie: number; none: number };
  criteria: CriterionAverage[];
  overallAverageA: number | null;
  overallAverageB: number | null;
}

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

interface Accumulator {
  sumA: number;
  countA: number;
  sumB: number;
  countB: number;
}

export function computeStats(evaluations: Evaluation[], rubrics: Rubric[]): EvaluationStats {
  const labels = criterionLabels(rubrics);
  const verdictCounts = { a: 0, b: 0, tie: 0, none: 0 };
  const perCriterion = new Map<string, Accumulator>();
  const order: string[] = [];
  let totalSumA = 0;
  let totalCountA = 0;
  let totalSumB = 0;
  let totalCountB = 0;

  for (const evaluation of evaluations) {
    switch (evaluation.verdict) {
      case 'a':
        verdictCounts.a += 1;
        break;
      case 'b':
        verdictCounts.b += 1;
        break;
      case 'tie':
        verdictCounts.tie += 1;
        break;
      default:
        verdictCounts.none += 1;
    }

    for (const score of evaluation.scores) {
      let accumulator = perCriterion.get(score.criterionId);
      if (!accumulator) {
        accumulator = { sumA: 0, countA: 0, sumB: 0, countB: 0 };
        perCriterion.set(score.criterionId, accumulator);
        order.push(score.criterionId);
      }
      if (score.scoreA !== null) {
        accumulator.sumA += score.scoreA;
        accumulator.countA += 1;
        totalSumA += score.scoreA;
        totalCountA += 1;
      }
      if (score.scoreB !== null) {
        accumulator.sumB += score.scoreB;
        accumulator.countB += 1;
        totalSumB += score.scoreB;
        totalCountB += 1;
      }
    }
  }

  const criteria: CriterionAverage[] = order.map((criterionId) => {
    const accumulator = perCriterion.get(criterionId) as Accumulator;
    return {
      criterionId,
      label: labels.get(criterionId) ?? criterionId,
      averageA: mean(accumulator.sumA, accumulator.countA),
      averageB: mean(accumulator.sumB, accumulator.countB),
      count: Math.max(accumulator.countA, accumulator.countB),
    };
  });

  return {
    total: evaluations.length,
    verdictCounts,
    criteria,
    overallAverageA: mean(totalSumA, totalCountA),
    overallAverageB: mean(totalSumB, totalCountB),
  };
}
