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
  lines.push(`Decided: ${stats.decided} · Ties: ${stats.ties} · No verdict: ${stats.noVerdict}`);

  if (stats.models.length > 0) {
    lines.push('');
    lines.push('## By model');
    lines.push('');
    lines.push('| Model | Comparisons | Wins | Losses | Ties | Win rate | Avg |');
    lines.push('| --- | --- | --- | --- | --- | --- | --- |');
    for (const model of stats.models) {
      lines.push(
        `| ${model.model} | ${model.evaluations} | ${model.wins} | ${model.losses} | ` +
          `${model.ties} | ${Math.round(model.winRate * 100)}% | ${formatAverage(model.overallAverage) || 'n/a'} |`,
      );
    }
  }

  if (stats.criteria.length > 0 && stats.models.length > 0) {
    lines.push('');
    lines.push('## Average by criterion');
    lines.push('');
    lines.push(`| Criterion | ${stats.models.map((m) => m.model).join(' | ')} |`);
    lines.push(`| --- | ${stats.models.map(() => '---').join(' | ')} |`);
    for (const criterion of stats.criteria) {
      const cells = stats.models.map((m) => formatAverage(criterion.perModel[m.model] ?? null) || 'n/a');
      lines.push(`| ${criterion.label} | ${cells.join(' | ')} |`);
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
