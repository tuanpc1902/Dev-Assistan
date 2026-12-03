import test from 'node:test';
import assert from 'node:assert/strict';
import { slugify, interpolate, extractText } from '../../src/utils/format.util.js';

test('slugifies accented text', () => assert.equal(slugify('Đăng nhập OTP'), 'dang-nhap-otp'));
test('interpolates known placeholders and empties unknown values', () => assert.equal(interpolate('{type}/{issueKey}-{summary}', { type: 'fix', issueKey: 'PSD-1', summary: 'bug' }), 'fix/PSD-1-bug'));
test('extracts text from Jira Atlassian Document Format', () => {
  const adf = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hello' }] }] };
  assert.equal(extractText(adf), 'Hello');
});
