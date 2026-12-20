import { parseCsv, promptsFromCsv, promptsFromJson } from './prompt-import';

describe('parseCsv', () => {
  it('parses quoted fields with commas and escaped quotes', () => {
    const rows = parseCsv('a,"b,c","d""e"\n1,2,3');
    expect(rows).toEqual([
      ['a', 'b,c', 'd"e'],
      ['1', '2', '3'],
    ]);
  });

  it('keeps newlines inside quoted fields', () => {
    const rows = parseCsv('text\n"line one\nline two"');
    expect(rows).toEqual([['text'], ['line one\nline two']]);
  });
});

describe('promptsFromCsv', () => {
  it('maps title, text and tags columns', () => {
    const result = promptsFromCsv('title,text,tags\nGreeting,Say hi,friendly;short');
    expect(result.errors).toEqual([]);
    expect(result.prompts).toHaveLength(1);
    expect(result.prompts[0].title).toBe('Greeting');
    expect(result.prompts[0].text).toBe('Say hi');
    expect(result.prompts[0].tags).toEqual(['friendly', 'short']);
  });

  it('accepts a "prompt" column as the text source', () => {
    const result = promptsFromCsv('prompt\nExplain recursion');
    expect(result.prompts[0].text).toBe('Explain recursion');
  });

  it('reports rows with missing text', () => {
    const result = promptsFromCsv('text\n\nValid');
    expect(result.prompts).toHaveLength(1);
    expect(result.errors).toHaveLength(1);
  });

  it('fails when the text column is absent', () => {
    const result = promptsFromCsv('name,notes\na,b');
    expect(result.prompts).toHaveLength(0);
    expect(result.errors.length).toBeGreaterThan(0);
  });
});

describe('promptsFromJson', () => {
  it('imports an array of prompt objects', () => {
    const result = promptsFromJson(
      JSON.stringify([
        { title: 'One', text: 'First', tags: ['a', 'b'] },
        { text: 'Second' },
      ]),
    );
    expect(result.errors).toEqual([]);
    expect(result.prompts).toHaveLength(2);
    expect(result.prompts[0].tags).toEqual(['a', 'b']);
    expect(result.prompts[1].title).toBe('');
  });

  it('accepts a single object', () => {
    const result = promptsFromJson(JSON.stringify({ text: 'Only one' }));
    expect(result.prompts).toHaveLength(1);
  });

  it('reports invalid JSON', () => {
    const result = promptsFromJson('{ not json');
    expect(result.prompts).toHaveLength(0);
    expect(result.errors).toEqual(['The file is not valid JSON.']);
  });

  it('skips items without text', () => {
    const result = promptsFromJson(JSON.stringify([{ title: 'x' }, { text: 'ok' }]));
    expect(result.prompts).toHaveLength(1);
    expect(result.errors).toHaveLength(1);
  });
});
