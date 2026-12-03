import test from 'node:test';
import assert from 'node:assert/strict';
import { AIContextService } from '../../src/services/ai/ai-context.service.js';

test('builds a prompt containing normalized Jira context', () => {
  const prompt = AIContextService.buildPrompt({
    issue: { key: 'PSD-123', issueType: 'Bug', summary: 'Export fails', description: 'Missing extractor', labels: ['export'], status: 'Open' },
    task: 'analyze'
  });
  assert.match(prompt, /PSD-123/);
  assert.match(prompt, /Export fails/);
  assert.match(prompt, /Missing extractor/);
  assert.match(prompt, /functional requirements/i);
});

test('requires a Jira issue key', () => {
  assert.throws(() => AIContextService.buildPrompt({ issue: {}, task: 'analyze' }), /Open a Jira issue/);
});
