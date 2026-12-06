import { interpolate, slugify } from '../../utils/format.util.js';
import { StorageService } from '../storage/storage.service.js';

const COMMIT_TYPES = Object.freeze({
  feature: 'feat', fix: 'fix', hotfix: 'hotfix', refactor: 'refactor', chore: 'chore', docs: 'docs', test: 'test'
});
const BRAND_NAME_STOP_WORDS = new Set([
  'a', 'an', 'the', 'to', 'for', 'of', 'on', 'in', 'and', 'or', 'with', 'from', 'by', 'at', 'into',
  'add', 'adds', 'added', 'adding', 'implement', 'implements', 'implemented', 'create', 'creates', 'created',
  'build', 'built', 'support', 'supports', 'enable', 'enables', 'allow', 'allows', 'provide', 'provides',
  'update', 'updates', 'improve', 'improves', 'enhance', 'enhances', 'handle', 'handles', 'manage', 'manages',
  'display', 'displays', 'show', 'shows', 'generate', 'generates', 'fix', 'fixes', 'remove', 'removes',
  'new', 'existing', 'user', 'users', 'page', 'screen', 'module', 'feature', 'functionality', 'system', 'application',
  'de', 'va', 'cho', 'cua', 'trong', 'tren', 'voi', 'tu', 'mot', 'cac', 'nham', 'giup', 'them', 'tao', 'cap', 'nhat', 'ho', 'tro'
]);

function buildBrandName(issueKey, summary) {
  const meaningfulText = String(summary || '')
    .replace(/^\s*\[[^\]]+\]\s*/, '')
    .replace(new RegExp(issueKey, 'ig'), ' ')
    .replace(/\b(?:so that|in order to|to help|to allow|to make it easier|for users to|so|để|nhằm)\b[\s\S]*$/i, ' ');
  const words = meaningfulText.match(/[\p{L}\p{N}]+/gu) || [];
  const keywords = words
    .map(word => slugify(word))
    .filter(word => word && !BRAND_NAME_STOP_WORDS.has(word));
  const name = keywords.slice(0, 5).join('-') || 'work-item';
  return `${issueKey}-${name}`;
}

function resolveBrandName(issueKey, summary, override) {
  if (!String(override || '').trim()) return buildBrandName(issueKey, summary);

  let candidate = String(override).trim();
  const prefix = `${issueKey}-`;
  if (candidate.toLowerCase().startsWith(prefix.toLowerCase())) candidate = candidate.slice(prefix.length);
  const segments = slugify(candidate).split('-').filter(Boolean);
  if (segments.length < 2 || segments.length > 5) {
    throw new Error('Brand name must contain 2–5 descriptive kebab-case segments.');
  }
  return `${issueKey}-${segments.join('-')}`;
}

function safeBranch(value) {
  const parts = String(value || '')
    .replace(/[^a-zA-Z0-9/_-]/g, '-')
    .split('/')
    .map(part => part.replace(/^-+|-+$/g, ''))
    .filter(Boolean);
  return parts.join('/').slice(0, 180).replace(/\/+$/g, '') || 'work/issue';
}

function powershellSingleQuote(value) {
  // PowerShell single-quoted strings are literal; embedded apostrophes are doubled.
  return `'${String(value ?? '').replace(/'/g, "''")}'`;
}
function bashSingleQuote(value) { return `'${String(value ?? '').replace(/'/g, "'\\''")}'`; }
function cmdDoubleQuote(value) {
  const text = String(value ?? '');
  // CMD expands percent and delayed-expansion markers even inside quotes, and
  // does not use backslash to escape a quote. Refuse values we cannot represent safely.
  if (/["%!^\x00-\x1f\x7f]/.test(text)) {
    throw new Error('Windows CMD cannot safely quote this commit message. Choose PowerShell or Bash, or remove quotes, %, !, and ^ from the message.');
  }
  return `"${text}"`;
}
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
    const brandName = resolveBrandName(issueKey, issue.summary, overrides.brandName);
    const rawScope = overrides.scope || issue.components?.[0] || '';
    const scope = slugify(rawScope).slice(0, 40).replace(/-+$/g, '');
    if (String(settings.commitTemplate || '').includes('{scope}') && !scope) {
      throw new Error('Enter a component or scope (for example, partner-login) for this commit format.');
    }
    const values = { type, commitType: COMMIT_TYPES[type] || type, issueKey, brandName, summary: summarySlug, scope };
    const branch = safeBranch(interpolate(settings.branchTemplate, values));
    const commit = interpolate(settings.commitTemplate, {
      ...values,
      summary: String(issue.summary).replace(/[\r\n]+/g, ' ').trim()
    }).replace(/[\r\n]+/g, ' ').trim();

    return {
      branch,
      brandName,
      commit,
      shell,
      checkout: `git switch -c ${quote(branch, shell)}`,
      commitCommand: `git commit -m ${quote(commit, shell)}`,
      push: `git push -u origin ${quote(branch, shell)}`
    };
  }
};
