const SECRET_PATTERNS = [
  /\b(?:sk|ghp|glpat)-[A-Za-z0-9_-]{12,}\b/g,
  /\b(?:api[_-]?key|token|secret|password)\s*[:=]\s*[^\s,;]+/gi,
  /https?:\/\/[^\s]+\.(?:internal|corp|local)(?:\/[^\s]*)?/gi
];

function redact(value) {
  return String(value || '').replace(/\b[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}\b/g, '[REDACTED_EMAIL]').replace(SECRET_PATTERNS[0], '[REDACTED_TOKEN]').replace(SECRET_PATTERNS[1], '[REDACTED_SECRET]').replace(SECRET_PATTERNS[2], '[REDACTED_INTERNAL_URL]');
}

function maskIssueKey(value) {
  return String(value || '').replace(/\b[A-Z][A-Z0-9]+-\d+\b/g, '[REDACTED_ISSUE_KEY]');
}

function maskUser(value) {
  return redact(value).replace(/\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,2}\b/g, '[REDACTED_USER]');
}

export const PrivacyService = {
  sanitizeIssue(issue, settings = {}) {
    if (settings.mode === 'full' && !settings.maskIssueKey && !settings.maskUsers) return issue;
    const sanitized = { ...issue };
    const clean = value => settings.maskUsers ? maskUser(value) : redact(value);
    for (const key of ['summary', 'status', 'issueType', 'priority', 'assignee', 'reporter', 'acceptanceCriteria']) sanitized[key] = clean(sanitized[key]);
    sanitized.description = settings.includeDescription === false ? '' : redact(sanitized.description);
    if (settings.maskIssueKey) {
      sanitized.key = maskIssueKey(sanitized.key);
      sanitized.summary = maskIssueKey(sanitized.summary);
      sanitized.description = maskIssueKey(sanitized.description);
    }
    sanitized.comments = settings.includeComments === false ? [] : (sanitized.comments || []).map(comment => ({ ...comment, author: clean(comment.author), body: redact(comment.body) }));
    sanitized.customFields = settings.includeCustomFields === false ? [] : (sanitized.customFields || []).map(field => ({ name: redact(field.name), value: redact(field.value) }));
    return sanitized;
  }
};
