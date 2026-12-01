import assert from 'node:assert/strict';
import test from 'node:test';

const KEY_NAME_REGEX = /^[A-Z0-9_]+$/;
const ENVIRONMENTS = new Set(['development', 'staging', 'production']);

function formatEnvLine(keyName: string, plainValue: string): string {
  const sanitized = plainValue.replace(/\r?\n/g, '\\n');
  const needsQuotes = /[\s#"'$]/.test(sanitized);
  return needsQuotes
    ? `${keyName}="${sanitized.replace(/"/g, '\\"')}"`
    : `${keyName}=${sanitized}`;
}

test('keyName regex accepts valid uppercase env names and rejects invalid ones', () => {
  assert.equal(KEY_NAME_REGEX.test('OPENAI_API_KEY'), true);
  assert.equal(KEY_NAME_REGEX.test('DB_URL_2'), true);
  assert.equal(KEY_NAME_REGEX.test('openai_api_key'), false);
  assert.equal(KEY_NAME_REGEX.test('OPENAI-API-KEY'), false);
  assert.equal(KEY_NAME_REGEX.test(''), false);
});

test('environment allowlist accepts only development, staging, production', () => {
  assert.equal(ENVIRONMENTS.has('development'), true);
  assert.equal(ENVIRONMENTS.has('staging'), true);
  assert.equal(ENVIRONMENTS.has('production'), true);
  assert.equal(ENVIRONMENTS.has('qa'), false);
});

test('formatEnvLine escapes newlines, quotes, spaces, and special characters', () => {
  assert.equal(formatEnvLine('SIMPLE_KEY', 'sk_12345'), 'SIMPLE_KEY=sk_12345');
  assert.equal(
    formatEnvLine('QUOTED_KEY', 'hello "world" #1'),
    'QUOTED_KEY="hello \\"world\\" #1"'
  );
  assert.equal(
    formatEnvLine('MULTILINE_KEY', 'line1\nline2'),
    'MULTILINE_KEY=line1\\nline2'
  );
});
