import test from 'node:test';
import assert from 'node:assert/strict';
import { interpolate, slugify, extractText, normalizeBaseUrl } from '../src/utils/format.util.js';

test('slugify creates a lowercase, URL-safe slug', () => {
  assert.equal(slugify('Implement Partner Account Configuration'), 'implement-partner-account-configuration');
  assert.equal(slugify('Cấu hình tài khoản'), 'cau-hinh-tai-khoan');
});

test('interpolate replaces known placeholders and blanks unknown values', () => {
  assert.equal(interpolate('{type}/{issueKey}-{summary}', { type: 'feature', issueKey: 'PSD-1', summary: 'new-flow' }), 'feature/PSD-1-new-flow');
  assert.equal(interpolate('x-{missing}', {}), 'x-');
});

test('extractText flattens Jira ADF text nodes', () => {
  const adf = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hello' }, { type: 'text', text: ' Jira' }] }, { type: 'paragraph', content: [{ type: 'text', text: 'World' }] }] };
  assert.equal(extractText(adf), 'Hello Jira\nWorld');
});

test('normalizeBaseUrl trims whitespace and trailing slashes', () => {
  assert.equal(normalizeBaseUrl(' https://example.atlassian.net/// '), 'https://example.atlassian.net');
});
