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
  .replace(': any', '');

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
