import { createEvaluation } from '../../models/evaluation';
import { createCriterion, createRubric } from '../../models/rubric';
import { averageScore, computeStats } from './stats';

const accuracy = createCriterion({ name: 'Accuracy' });
const style = createCriterion({ name: 'Style' });
const rubric = createRubric({ criteria: [accuracy, style] });

function evaluationWith(
  verdict: 'a' | 'b' | 'tie' | null,
  scores: { a: number | null; b: number | null }[],
) {
  return createEvaluation({
    rubricId: rubric.id,
    verdict,
    scores: [
      { criterionId: accuracy.id, scoreA: scores[0].a, scoreB: scores[0].b },
      { criterionId: style.id, scoreA: scores[1].a, scoreB: scores[1].b },
    ],
  });
}

describe('averageScore', () => {
  it('averages non-null scores for a side', () => {
    const evaluation = evaluationWith('a', [
      { a: 4, b: 2 },
      { a: 2, b: null },
    ]);
    expect(averageScore(evaluation, 'a')).toBe(3);
    expect(averageScore(evaluation, 'b')).toBe(2);
  });

  it('returns null when a side has no scores', () => {
    const evaluation = evaluationWith(null, [
      { a: null, b: 1 },
      { a: null, b: 3 },
    ]);
    expect(averageScore(evaluation, 'a')).toBeNull();
  });
});

describe('computeStats', () => {
  it('counts verdicts and averages per criterion', () => {
    const stats = computeStats(
      [
        evaluationWith('a', [
          { a: 4, b: 2 },
          { a: 5, b: 3 },
        ]),
        evaluationWith('tie', [
          { a: 2, b: 2 },
          { a: 3, b: 3 },
        ]),
      ],
      [rubric],
    );

    expect(stats.total).toBe(2);
    expect(stats.verdictCounts).toEqual({ a: 1, b: 0, tie: 1, none: 0 });

    const accuracyAverage = stats.criteria.find((c) => c.label === 'Accuracy');
    expect(accuracyAverage?.averageA).toBe(3);
    expect(accuracyAverage?.averageB).toBe(2);
    expect(stats.overallAverageA).toBe(3.5);
  });

  it('labels criteria missing from rubrics by their id', () => {
    const orphan = createEvaluation({
      scores: [{ criterionId: 'ghost', scoreA: 1, scoreB: 1 }],
    });
    const stats = computeStats([orphan], []);
    expect(stats.criteria[0].label).toBe('ghost');
  });
});
