import test from 'node:test';
import assert from 'node:assert/strict';
import { GitCommandService } from '../../src/services/git/git-command.service.js';
import { StorageService } from '../../src/services/storage/storage.service.js';

const memory = new Map();
globalThis.chrome = {
  storage: { local: {
    async get(key) { return memory.has(key) ? { [key]: memory.get(key) } : {}; },
    async set(values) { for (const [key, value] of Object.entries(values)) memory.set(key, value); }
  } }
};

await import('../../src/core/constants.js');

test('generates branch and commands from Jira issue', async () => {
  const result = await GitCommandService.generate({ key: 'PSD-123', summary: 'Add OTP validation', components: ['partner-login'] });
  assert.equal(result.brandName, 'PSD-123-otp-validation');
  assert.equal(result.branch, 'feature/PSD-123-otp-validation');
  assert.match(result.checkout, /^git switch -c/);
  assert.equal(result.commit, 'feat(partner-login): [PSD-123] Add OTP validation');
  assert.match(result.push, /^git push -u origin/);
});

test('rejects incomplete issue context', async () => {
  await assert.rejects(() => GitCommandService.generate({ key: 'PSD-1' }), /Issue Key and Summary/);
});

test('sanitizes branch input and supports custom type/scope', async () => {
  await StorageService.set('git', { branchTemplate: '{type}/{issueKey}-{scope}-{summary}' });
  const result = await GitCommandService.generate(
    { key: 'PSD-9', summary: 'Fix unsafe / branch name' },
    { type: 'fix', scope: 'auth/security' }
  );
  assert.match(result.branch, /^[a-zA-Z0-9/_-]+$/);
  assert.ok(result.branch.startsWith('fix/PSD-9-auth-security-'));
});

test('quotes generated commands as literal PowerShell arguments', async () => {
  await StorageService.set('git', { commitTemplate: 'feat: {summary}' });
  const result = await GitCommandService.generate({
    key: 'PSD-10',
    summary: "Handle $(Get-Content secrets.txt) and `Write-Output` 'quoted'"
  });

  assert.equal(result.commitCommand, "git commit -m 'feat: Handle $(Get-Content secrets.txt) and `Write-Output` ''quoted'''" );
  assert.match(result.checkout, /^git switch -c 'feature\/PSD-10-/);
  assert.match(result.push, /^git push -u origin 'feature\/PSD-10-/);
});
