import test from 'node:test';
import assert from 'node:assert/strict';
import { GitMessageService } from '../../src/services/git/git-message.service.js';

test('feature maps to feat and formats message', () => {
  const result = GitMessageService.build({ key: 'PSD-12345', summary: 'Add OTP validation' }, { branchType: 'feature', component: 'partner-auth' });
  assert.equal(result.branch, 'feature/PSD-12345-add-otp-validation');
  assert.equal(result.message, 'feat(partner-auth): [PSD-12345] - Add OTP validation');
});

test('hotfix maps to hotfix', () => {
  const result = GitMessageService.build({ key: 'PSD-8', summary: 'Fix login' }, { branchType: 'hotfix', component: 'login' });
  assert.equal(result.message, 'hotfix(login): [PSD-8] - Fix login');
});

test('rejects unsupported branch type and unsafe component', () => {
  assert.throws(() => GitMessageService.build({ key: 'A-1', summary: 'x' }, { branchType: 'fix', component: 'api' }));
  assert.throws(() => GitMessageService.build({ key: 'A-1', summary: 'x' }, { branchType: 'feature', component: 'api:evil' }));
});
