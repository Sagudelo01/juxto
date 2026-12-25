import { Evaluation, createEvaluation, createResponse } from '../../models/evaluation';
import { createCriterion, createRubric } from '../../models/rubric';
import { averageScore, computeStats } from './stats';

const accuracy = createCriterion({ name: 'Accuracy' });
const style = createCriterion({ name: 'Style' });
const rubric = createRubric({ criteria: [accuracy, style] });

function evaluation(options: {
  modelA: string;
  modelB: string;
  a: [number, number];
  b: [number, number];
  verdict: 'a' | 'b' | 'tie' | null;
}): Evaluation {
  return createEvaluation({
    rubricId: rubric.id,
    verdict: options.verdict,
    responseA: createResponse({ modelLabel: options.modelA }),
    responseB: createResponse({ modelLabel: options.modelB }),
    scores: [
      { criterionId: accuracy.id, scoreA: options.a[0], scoreB: options.b[0] },
      { criterionId: style.id, scoreA: options.a[1], scoreB: options.b[1] },
    ],
  });
}

/** Swaps the two sides of an evaluation, flipping the verdict to match. */
function swapSides(source: Evaluation): Evaluation {
  const flipped = source.verdict === 'a' ? 'b' : source.verdict === 'b' ? 'a' : source.verdict;
  return {
    ...source,
    verdict: flipped,
    responseA: source.responseB,
    responseB: source.responseA,
    scores: source.scores.map((score) => ({
      criterionId: score.criterionId,
      scoreA: score.scoreB,
      scoreB: score.scoreA,
    })),
  };
}

describe('averageScore', () => {
  it('averages non-null scores for a side', () => {
    const evaluated = evaluation({ modelA: 'x', modelB: 'y', a: [4, 2], b: [2, 2], verdict: 'a' });
    expect(averageScore(evaluated, 'a')).toBe(3);
  });
});

describe('computeStats', () => {
  const data: Evaluation[] = [
    evaluation({ modelA: 'Alpha', modelB: 'Beta', a: [4, 5], b: [2, 3], verdict: 'a' }),
    evaluation({ modelA: 'Beta', modelB: 'Alpha', a: [2, 2], b: [5, 4], verdict: 'b' }),
    evaluation({ modelA: 'Alpha', modelB: 'Beta', a: [3, 3], b: [3, 3], verdict: 'tie' }),
  ];

  it('aggregates wins and averages by model name, not by position', () => {
    const stats = computeStats(data, [rubric]);
    expect(stats.total).toBe(3);
    expect(stats.decided).toBe(2);
    expect(stats.ties).toBe(1);

    const alpha = stats.models.find((model) => model.model === 'Alpha');
    const beta = stats.models.find((model) => model.model === 'Beta');
    expect(alpha).toBeDefined();
    expect(alpha?.wins).toBe(2);
    expect(alpha?.losses).toBe(0);
    expect(alpha?.ties).toBe(1);
    expect(alpha?.overallAverage).toBe(4); // (4+5 + 5+4 + 3+3) / 6
    expect(beta?.wins).toBe(0);
    expect(beta?.losses).toBe(2);
  });

  it('reports per-criterion averages per model', () => {
    const stats = computeStats(data, [rubric]);
    const accuracyRow = stats.criteria.find((c) => c.label === 'Accuracy');
    expect(accuracyRow?.perModel['Alpha']).toBeCloseTo(4, 5); // (4+5+3)/3
    expect(accuracyRow?.perModel['Beta']).toBeCloseTo(7 / 3, 5); // (2+2+3)/3
  });

  it('is invariant when A and B are shuffled (blind mode safety)', () => {
    const original = computeStats(data, [rubric]);
    const shuffled = computeStats(
      data.map((evaluated, index) => (index % 2 === 0 ? swapSides(evaluated) : evaluated)),
      [rubric],
    );

    const byName = (stats: typeof original) =>
      [...stats.models].sort((a, b) => a.model.localeCompare(b.model));

    expect(byName(shuffled)).toEqual(byName(original));
    expect(shuffled.decided).toBe(original.decided);
    expect(shuffled.ties).toBe(original.ties);

    for (const criterion of original.criteria) {
      const other = shuffled.criteria.find((c) => c.criterionId === criterion.criterionId);
      expect(other?.perModel).toEqual(criterion.perModel);
    }
  });
});
