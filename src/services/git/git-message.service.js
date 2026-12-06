import { slugify } from '../../utils/format.util.js';

// Legacy commit-preview formatter. The active Git Assistant uses GitCommandService.
const BRANCH_TYPES = Object.freeze({ feature: 'feat', hotfix: 'hotfix' });
export const GitMessageService = Object.freeze({
  build(issue, options = {}) {
    if (!issue?.key || !issue?.summary) throw new Error('Jira Issue Key and Summary are required.');
    const branchType = String(options.branchType || 'feature').toLowerCase();
    const messageType = BRANCH_TYPES[branchType];
    if (!messageType) throw new Error('Branch type must be feature or hotfix.');
    const component = String(options.component || '').trim();
    if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,39}$/.test(component)) throw new Error('Component is required and must use 1-40 letters, numbers, dots, underscores or hyphens.');
    const issueKey = String(issue.key).toUpperCase();
    const summary = String(issue.summary).replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
    const slug = slugify(summary).slice(0, 64).replace(/-+$/g, '') || 'work';
    return { branchType, messageType, component, branch: `${branchType}/${issueKey}-${slug}`, message: `${messageType}(${component}): [${issueKey}] ${summary}` };
  }
});
