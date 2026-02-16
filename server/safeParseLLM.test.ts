import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

// Extract safeParseLLM from routers.ts for testing
// Since it's a module-private function, we test it by evaluating the source
const routersSource = fs.readFileSync(
  path.resolve(__dirname, 'routers.ts'),
  'utf-8'
);

// Extract the function source and create a testable version
const fnMatch = routersSource.match(
  /function safeParseLLM\(raw: string \| null \| undefined\): any \{[\s\S]*?^}/m
);

if (!fnMatch) throw new Error('Could not extract safeParseLLM from routers.ts');

// Create a JS-compatible version (strip TS types)
const fnSource = fnMatch[0]
  .replace('raw: string | null | undefined', 'raw')
  .replace(': any', '')
  .replace(/as Error/g, '')  // strip TS type assertions
  .replace(/as const/g, '');

// eslint-disable-next-line no-new-func
const safeParseLLM = new Function('raw', fnSource.replace(/^function safeParseLLM\(raw\)\s*\{/, '').replace(/\}$/, ''));

describe('safeParseLLM — V0.2.24 Control Character Fix', () => {
  it('should parse clean JSON without issues', () => {
    const input = '{"name": "test", "value": 42}';
    expect(safeParseLLM(input)).toEqual({ name: 'test', value: 42 });
  });

  it('should strip markdown code fences', () => {
    const input = '```json\n{"name": "test"}\n```';
    expect(safeParseLLM(input)).toEqual({ name: 'test' });
  });

  it('should fix trailing commas', () => {
    const input = '{"items": [1, 2, 3,], "name": "test",}';
    expect(safeParseLLM(input)).toEqual({ items: [1, 2, 3], name: 'test' });
  });

  it('should handle raw newlines inside JSON string values', () => {
    // This is the exact error case: LLM returns a string with literal newlines
    const input = '{"prompt": "Line 1\nLine 2\nLine 3", "title": "Test"}';
    const result = safeParseLLM(input);
    expect(result.title).toBe('Test');
    expect(result.prompt).toContain('Line 1');
    expect(result.prompt).toContain('Line 2');
  });

  it('should handle raw tabs inside JSON string values', () => {
    const input = '{"content": "Col1\tCol2\tCol3", "type": "table"}';
    const result = safeParseLLM(input);
    expect(result.type).toBe('table');
    expect(result.content).toContain('Col1');
  });

  it('should handle raw carriage returns inside JSON string values', () => {
    const input = '{"text": "Line 1\r\nLine 2", "ok": true}';
    const result = safeParseLLM(input);
    expect(result.ok).toBe(true);
    expect(result.text).toContain('Line 1');
  });

  it('should preserve properly escaped sequences', () => {
    const input = '{"text": "already\\nescaped\\ttabs", "ok": true}';
    const result = safeParseLLM(input);
    expect(result.ok).toBe(true);
    expect(result.text).toBe('already\nescaped\ttabs');
  });

  it('should handle mixed raw and escaped control characters', () => {
    // Raw newline between "hello" and "world", plus an already-escaped \\n
    const raw = '{"a": "hello\nworld", "b": "foo\\nbar"}';
    const result = safeParseLLM(raw);
    expect(result.a).toContain('hello');
    expect(result.a).toContain('world');
    expect(result.b).toBe('foo\nbar');
  });

  it('should handle deeply nested JSON with control characters', () => {
    const input = '{"outer": {"inner": "value\nwith\nnewlines"}, "array": ["item\tone", "item\ttwo"]}';
    const result = safeParseLLM(input);
    expect(result.outer.inner).toContain('value');
    expect(result.array).toHaveLength(2);
  });

  it('should throw on empty input', () => {
    expect(() => safeParseLLM(null)).toThrow('Empty LLM response');
    expect(() => safeParseLLM(undefined)).toThrow('Empty LLM response');
    expect(() => safeParseLLM('')).toThrow('Empty LLM response');
  });

  it('should handle a realistic LLM sprint prompt response with control chars', () => {
    // Simulate the exact error: a large JSON with raw newlines in the prompt field
    const prompt = 'You are AEGIS-1.\n\n## Context\nSprint S1: Intent Engine v2\n\n### Tasks\n1. Unify engines\n2. Test coverage\n\n### Anti-Drift\n- No scope creep\n- Follow SSOT';
    const input = `{"title": "Master Prompt for S1", "prompt": "${prompt.replace(/"/g, '\\"')}", "complexity": "HIGH"}`;
    // This would fail with raw JSON.parse because of literal newlines
    const result = safeParseLLM(input);
    expect(result.title).toBe('Master Prompt for S1');
    expect(result.complexity).toBe('HIGH');
    expect(result.prompt).toContain('AEGIS-1');
    expect(result.prompt).toContain('Anti-Drift');
  });

  it('should handle other control characters (bell, backspace, etc.) by replacing with space', () => {
    // \x07 = bell, \x08 = backspace — should become spaces
    const input = '{"text": "hello\x07world\x08test", "ok": true}';
    const result = safeParseLLM(input);
    expect(result.ok).toBe(true);
    expect(result.text).toBe('hello world test');
  });
});

describe('safeParseLLM — V0.2.42 Invalid Escape Sequence Fix', () => {
  it('should handle invalid escape \\a inside strings', () => {
    const raw = '{"text": "hello\\aworld"}';
    const result = safeParseLLM(raw);
    expect(result.text).toBe('helloaworld');
  });

  it('should handle invalid escape \\v inside strings', () => {
    const raw = '{"text": "hello\\vworld"}';
    const result = safeParseLLM(raw);
    expect(result.text).toBe('hellovworld');
  });

  it('should handle invalid escape \\x inside strings', () => {
    const raw = '{"text": "hello\\x20world"}';
    const result = safeParseLLM(raw);
    expect(result.text).toBe('hellox20world');
  });

  it('should handle invalid escape \\0 inside strings', () => {
    const raw = '{"text": "hello\\0world"}';
    const result = safeParseLLM(raw);
    expect(result.text).toBe('hello0world');
  });

  it('should preserve valid escape \\n inside strings', () => {
    const raw = '{"text": "hello\\nworld"}';
    const result = safeParseLLM(raw);
    expect(result.text).toBe('hello\nworld');
  });

  it('should preserve valid escape \\t inside strings', () => {
    const raw = '{"text": "hello\\tworld"}';
    const result = safeParseLLM(raw);
    expect(result.text).toBe('hello\tworld');
  });

  it('should handle multiple invalid escapes in one string', () => {
    const raw = '{"text": "\\a\\v\\x\\0 mixed \\n valid"}';
    const result = safeParseLLM(raw);
    expect(result.text).toBe('avx0 mixed \n valid');
  });

  it('should handle single quotes escaped as invalid JSON escape', () => {
    const raw = '{"text": "it\\\'s a test"}';
    const result = safeParseLLM(raw);
    expect(result.text).toBe("it's a test");
  });

  it('should handle complex nested JSON with invalid escapes', () => {
    const raw = '{"items": [{"name": "test\\x20item", "desc": "line1\\nline2\\aend"}]}';
    const result = safeParseLLM(raw);
    expect(result.items).toHaveLength(1);
    expect(result.items[0].name).toBe('testx20item');
    expect(result.items[0].desc).toBe('line1\nline2aend');
  });

  it('should handle \\uXXXX unicode escapes correctly', () => {
    const raw = '{"text": "hello\\u0020world"}';
    const result = safeParseLLM(raw);
    expect(result.text).toBe('hello world');
  });

  it('should handle the Bad escaped character at position error pattern', () => {
    // Simulate a large JSON with invalid escapes at high position
    const longText = 'A'.repeat(14000) + '\\a' + 'B'.repeat(370);
    const raw = `{"content": "${longText}"}`;
    expect(() => safeParseLLM(raw)).not.toThrow();
    const result = safeParseLLM(raw);
    expect(result.content).toContain('A');
    expect(result.content).toContain('B');
  });
});
