const SECRET_PATTERNS = [
  /\b(?:sk-(?:proj-|ant-api\d+-)?[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,}|glpat-[A-Za-z0-9_-]{16,}|AIza[0-9A-Za-z_-]{30,}|AKIA[0-9A-Z]{16})\b/gi,
  /\bBearer\s+[A-Za-z0-9._~+/-]+=*/gi,
  /\b(?:api[_-]?key|access[_-]?token|refresh[_-]?token|client[_-]?secret|token|secret|password)\s*[:=]\s*(?:"[^"]*"|'[^']*'|[^\s,;]+)/gi,
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{8,}\b/g,
  /-----BEGIN(?: [A-Z0-9]+)* PRIVATE KEY-----[\s\S]*?-----END(?: [A-Z0-9]+)* PRIVATE KEY-----/gi,
  /https?:\/\/[^/\s:@]+:[^/\s@]+@[^\s]+/gi,
  /https?:\/\/(?:(?:localhost|\[::1\]|127(?:\.\d{1,3}){3}|10(?:\.\d{1,3}){3}|192\.168(?:\.\d{1,3}){2}|172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2})\b|[a-z0-9.-]+\.(?:internal|corp|local|test|lan|intranet))(?::\d+)?(?:\/[^\s]*)?/gi
];

function redact(value) {
  return String(value || '')
    .replace(/\b[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}\b/g, '[REDACTED_EMAIL]')
    .replace(SECRET_PATTERNS[0], '[REDACTED_TOKEN]')
    .replace(SECRET_PATTERNS[1], 'Bearer [REDACTED_TOKEN]')
    .replace(SECRET_PATTERNS[2], '[REDACTED_SECRET]')
    .replace(SECRET_PATTERNS[3], '[REDACTED_TOKEN]')
    .replace(SECRET_PATTERNS[4], '[REDACTED_PRIVATE_KEY]')
    .replace(SECRET_PATTERNS[5], '[REDACTED_URL_CREDENTIALS]')
    .replace(SECRET_PATTERNS[6], '[REDACTED_INTERNAL_URL]');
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
