import { Evaluation, Verdict } from '../../models/evaluation';
import { Rubric } from '../../models/rubric';
import { averageScore, computeStats } from '../stats/stats';

function csvEscape(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function isoDate(ms: number): string {
  return new Date(ms).toISOString();
}

function verdictLabel(verdict: Verdict): string {
  return verdict ?? 'none';
}

function formatAverage(value: number | null): string {
  return value === null ? '' : value.toFixed(2);
}

/** One JSON object per line; the lossless format for re-import or tooling. */
export function toJsonl(evaluations: Evaluation[]): string {
  return evaluations.map((evaluation) => JSON.stringify(evaluation)).join('\n');
}

const CSV_HEADER = [
  'id',
  'createdAt',
  'prompt',
  'modelA',
  'modelB',
  'verdict',
  'averageA',
  'averageB',
  'justification',
];

/** A flat, spreadsheet-friendly row per evaluation. */
export function toCsv(evaluations: Evaluation[]): string {
  const rows = [CSV_HEADER.join(',')];
  for (const evaluation of evaluations) {
    const cells = [
      evaluation.id,
      isoDate(evaluation.createdAt),
      evaluation.promptText,
      evaluation.responseA.modelLabel,
      evaluation.responseB.modelLabel,
      verdictLabel(evaluation.verdict),
      formatAverage(averageScore(evaluation, 'a')),
      formatAverage(averageScore(evaluation, 'b')),
      evaluation.justification,
    ];
    rows.push(cells.map((cell) => csvEscape(String(cell))).join(','));
  }
  return rows.join('\n');
}

/** A human-readable Markdown summary with aggregate stats and a per-item list. */
export function toReport(evaluations: Evaluation[], rubrics: Rubric[]): string {
  const stats = computeStats(evaluations, rubrics);
  const lines: string[] = [];

  lines.push('# Juxto evaluation report');
  lines.push('');
  lines.push(`Generated: ${isoDate(Date.now())}`);
  lines.push('');
  lines.push(`Total evaluations: ${stats.total}`);
  lines.push('');
  lines.push('## Verdicts');
  lines.push('');
  lines.push(`- A is better: ${stats.verdictCounts.a}`);
  lines.push(`- B is better: ${stats.verdictCounts.b}`);
  lines.push(`- Tie: ${stats.verdictCounts.tie}`);
  lines.push(`- No verdict: ${stats.verdictCounts.none}`);
  lines.push('');
  lines.push(
    `Overall average score — A: ${formatAverage(stats.overallAverageA) || 'n/a'}, ` +
      `B: ${formatAverage(stats.overallAverageB) || 'n/a'}`,
  );

  if (stats.criteria.length > 0) {
    lines.push('');
    lines.push('## Average by criterion');
    lines.push('');
    lines.push('| Criterion | A | B | Count |');
    lines.push('| --- | --- | --- | --- |');
    for (const criterion of stats.criteria) {
      lines.push(
        `| ${criterion.label} | ${formatAverage(criterion.averageA) || 'n/a'} | ` +
          `${formatAverage(criterion.averageB) || 'n/a'} | ${criterion.count} |`,
      );
    }
  }

  if (evaluations.length > 0) {
    lines.push('');
    lines.push('## Evaluations');
    lines.push('');
    for (const evaluation of evaluations) {
      const prompt = evaluation.promptText.replace(/\s+/g, ' ').trim();
      const snippet = prompt.length > 80 ? `${prompt.slice(0, 80)}…` : prompt || '(no prompt)';
      lines.push(`- ${isoDate(evaluation.createdAt)} — ${verdictLabel(evaluation.verdict)} — ${snippet}`);
    }
  }

  return `${lines.join('\n')}\n`;
}
