import { Prompt, createPrompt } from '../../models/prompt';

export interface ImportResult {
  prompts: Prompt[];
  errors: string[];
}

/** Parses CSV text into rows of fields, following RFC 4180 quoting rules. */
export function parseCsv(input: string): string[][] {
  const text = input.replace(/\r\n?/g, '\n');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  let i = 0;

  while (i < text.length) {
    const char = text[i];
    if (inQuotes) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"';
        i += 2;
        continue;
      }
      if (char === '"') {
        inQuotes = false;
        i += 1;
        continue;
      }
      field += char;
      i += 1;
      continue;
    }
    if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
    i += 1;
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function splitTags(raw: string): string[] {
  return raw
    .split(/[;|]/)
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0);
}

/**
 * Builds prompts from CSV text. The header must contain a `text` (or `prompt`)
 * column; `title` and `tags` are optional. Tags are separated by `;` or `|`.
 */
export function promptsFromCsv(input: string): ImportResult {
  const rows = parseCsv(input.trim());
  if (rows.length < 2) {
    return { prompts: [], errors: ['The CSV needs a header row and at least one data row.'] };
  }
  const header = rows[0].map((cell) => cell.trim().toLowerCase());
  const titleIndex = header.indexOf('title');
  const tagsIndex = header.indexOf('tags');
  const textIndex = header.indexOf('text') >= 0 ? header.indexOf('text') : header.indexOf('prompt');
  if (textIndex < 0) {
    return { prompts: [], errors: ['The CSV must have a "text" or "prompt" column.'] };
  }

  const prompts: Prompt[] = [];
  const errors: string[] = [];
  for (let r = 1; r < rows.length; r += 1) {
    const cells = rows[r];
    const content = (cells[textIndex] ?? '').trim();
    if (content.length === 0) {
      errors.push(`Row ${r + 1}: missing prompt text.`);
      continue;
    }
    prompts.push(
      createPrompt({
        title: titleIndex >= 0 ? (cells[titleIndex] ?? '').trim() : '',
        text: content,
        tags: tagsIndex >= 0 ? splitTags(cells[tagsIndex] ?? '') : [],
      }),
    );
  }
  return { prompts, errors };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readTags(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((tag): tag is string => typeof tag === 'string');
}

/**
 * Builds prompts from JSON text: either an array of prompt objects or a single
 * object. Each item needs a non-empty string `text`; `title` and `tags` are
 * optional.
 */
export function promptsFromJson(input: string): ImportResult {
  let data: unknown;
  try {
    data = JSON.parse(input);
  } catch {
    return { prompts: [], errors: ['The file is not valid JSON.'] };
  }
  const items = Array.isArray(data) ? data : [data];
  const prompts: Prompt[] = [];
  const errors: string[] = [];

  items.forEach((item, index) => {
    if (!isRecord(item) || typeof item['text'] !== 'string' || item['text'].trim().length === 0) {
      errors.push(`Item ${index + 1}: missing prompt text.`);
      return;
    }
    prompts.push(
      createPrompt({
        title: typeof item['title'] === 'string' ? item['title'] : '',
        text: item['text'].trim(),
        tags: readTags(item['tags']),
      }),
    );
  });
  return { prompts, errors };
}
