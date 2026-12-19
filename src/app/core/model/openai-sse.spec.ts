import { dataPayloads, parseDataPayload, splitSseEvents } from './openai-sse';

describe('openai-sse', () => {
  it('splits complete events and keeps the trailing partial', () => {
    const { events, rest } = splitSseEvents('data: a\n\ndata: b\n\ndata: c');
    expect(events).toEqual(['data: a', 'data: b']);
    expect(rest).toBe('data: c');
  });

  it('ignores blank events', () => {
    const { events } = splitSseEvents('data: a\n\n\n\ndata: b\n\n');
    expect(events).toEqual(['data: a', 'data: b']);
  });

  it('extracts data payloads from an event block', () => {
    expect(dataPayloads('event: message\ndata: {"x":1}')).toEqual(['{"x":1}']);
  });

  it('reads the content delta from a chunk', () => {
    const payload = JSON.stringify({ choices: [{ delta: { content: 'Hello' } }] });
    expect(parseDataPayload(payload)).toEqual({ done: false, delta: 'Hello' });
  });

  it('signals completion on [DONE]', () => {
    expect(parseDataPayload('[DONE]')).toEqual({ done: true, delta: '' });
  });

  it('treats malformed payloads as empty deltas', () => {
    expect(parseDataPayload('not json')).toEqual({ done: false, delta: '' });
  });
});
