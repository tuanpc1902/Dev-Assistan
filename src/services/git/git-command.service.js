import { interpolate, slugify } from '../../utils/format.util.js';
import { StorageService } from '../storage/storage.service.js';

function safeBranch(value) {
  return String(value || '')
    .replace(/[^a-zA-Z0-9/_-]/g, '-')
    .replace(/\/{2,}/g, '/')
    .replace(/\.{2,}/g, '.')
    .replace(/^[./-]+|[./-]+$/g, '')
    .slice(0, 180) || 'work/issue';
}

function powershellSingleQuote(value) {
  // PowerShell single-quoted strings are literal; embedded apostrophes are doubled.
  return `'${String(value ?? '').replace(/'/g, "''")}'`;
}
function bashSingleQuote(value) { return `'${String(value ?? '').replace(/'/g, "'\\''")}'`; }
function cmdDoubleQuote(value) { return `"${String(value ?? '').replace(/[\"%]/g, char => char === '"' ? '\\"' : '%%')}"`; }
function quote(value, shell) { return shell === 'bash' ? bashSingleQuote(value) : shell === 'cmd' ? cmdDoubleQuote(value) : powershellSingleQuote(value); }

export const GitCommandService = {
  async generate(issue, overrides = {}) {
    if (!issue?.key || !issue?.summary) {
      throw new Error('A Jira issue with both Issue Key and Summary is required.');
    }

    const settings = await StorageService.get('git');
    const shell = String(overrides.shell || 'powershell').toLowerCase();
    const type = String(overrides.type || settings.defaultType || 'feature').trim().toLowerCase();
    const maxLength = Math.max(20, Math.min(120, Number(settings.maxSummaryLength) || 72));
    const summarySlug = slugify(issue.summary).slice(0, maxLength).replace(/-+$/g, '');
    const issueKey = String(issue.key).toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    const scope = String(overrides.scope || '').trim().replace(/[^a-zA-Z0-9_-]/g, '-');
    const values = { type, issueKey, summary: summarySlug, scope };
    const branch = safeBranch(interpolate(settings.branchTemplate, values));
    const commit = interpolate(settings.commitTemplate, {
      ...values,
      summary: String(issue.summary).replace(/[\r\n]+/g, ' ').trim()
    }).replace(/[\r\n]+/g, ' ').trim();

    return {
      branch,
      commit,
      shell,
      checkout: `git switch -c ${quote(branch, shell)}`,
      commitCommand: `git commit -m ${quote(commit, shell)}`,
      push: `git push -u origin ${quote(branch, shell)}`
    };
  }
};
