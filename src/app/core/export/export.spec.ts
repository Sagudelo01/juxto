import { createEvaluation, createResponse } from '../../models/evaluation';
import { createCriterion, createRubric } from '../../models/rubric';
import { toCsv, toJsonl, toReport } from './export';

const criterion = createCriterion({ name: 'Accuracy' });
const rubric = createRubric({ criteria: [criterion] });

function sample() {
  return createEvaluation({
    promptText: 'Compare, with care',
    rubricId: rubric.id,
    verdict: 'a',
    responseA: createResponse({ modelLabel: 'model-a' }),
    responseB: createResponse({ modelLabel: 'model-b' }),
    scores: [{ criterionId: criterion.id, scoreA: 4, scoreB: 2 }],
  });
}

describe('toJsonl', () => {
  it('writes one parseable object per line', () => {
    const output = toJsonl([sample(), sample()]);
    const lines = output.split('\n');
    expect(lines).toHaveLength(2);
    expect(JSON.parse(lines[0]).verdict).toBe('a');
  });
});

describe('toCsv', () => {
  it('includes a header and escapes commas', () => {
    const output = toCsv([sample()]);
    const lines = output.split('\n');
    expect(lines[0]).toBe('id,createdAt,prompt,modelA,modelB,verdict,averageA,averageB,justification');
    expect(lines[1]).toContain('"Compare, with care"');
    expect(lines[1]).toContain('model-a');
    expect(lines[1]).toContain('4.00');
  });
});

describe('toReport', () => {
  it('summarises totals and per-model results', () => {
    const report = toReport([sample()], [rubric]);
    expect(report).toContain('Total evaluations: 1');
    expect(report).toContain('## By model');
    expect(report).toContain('model-a');
    expect(report).toContain('| Accuracy |');
  });
});
