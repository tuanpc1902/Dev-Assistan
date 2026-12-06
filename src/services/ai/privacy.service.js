const SECRET_PATTERNS = [
  /\b(?:sk|ghp|glpat)-[A-Za-z0-9_-]{12,}\b/g,
  /\b(?:api[_-]?key|token|secret|password)\s*[:=]\s*[^\s,;]+/gi,
  /https?:\/\/[^\s]+\.(?:internal|corp|local)(?:\/[^\s]*)?/gi
];

function redact(value) {
  return String(value || '')
    .replace(/\b[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}\b/g, '[REDACTED_EMAIL]')
    .replace(SECRET_PATTERNS[0], '[REDACTED_TOKEN]')
    .replace(SECRET_PATTERNS[1], '[REDACTED_SECRET]')
    .replace(SECRET_PATTERNS[2], '[REDACTED_INTERNAL_URL]');
}

function maskIssueKey(value) {
  return String(value || '').replace(/\b[A-Z][A-Z0-9_]+-\d+\b/gi, '[REDACTED_ISSUE_KEY]');
}

function maskUser(value) {
  return String(value || '').replace(/\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,2}\b/g, '[REDACTED_USER]');
}

function sanitizeString(value, settings) {
  let result = settings.mode === 'full' ? String(value || '') : redact(value);
  if (settings.maskUsers) result = maskUser(result);
  if (settings.maskIssueKey) result = maskIssueKey(result);
  return result;
}

function sanitizeValue(value, settings) {
  if (typeof value === 'string') return sanitizeString(value, settings);
  if (Array.isArray(value)) return value.map(item => sanitizeValue(item, settings));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, sanitizeValue(item, settings)]));
  }
  return value;
}

export const PrivacyService = {
  sanitizeText(value, settings = {}) {
    return sanitizeString(value, settings);
  },

  sanitizeIssue(issue, settings = {}) {
    if (!issue || typeof issue !== 'object') return issue;
    const sanitized = sanitizeValue(issue, settings);
    if (settings.includeDescription === false) {
      sanitized.description = '';
      sanitized.descriptionHtml = '';
    }
    if (settings.includeComments === false) sanitized.comments = [];
    if (settings.includeCustomFields === false) sanitized.customFields = [];
    return sanitized;
  }
};
