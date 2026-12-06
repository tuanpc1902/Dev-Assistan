export const STORAGE_KEYS = Object.freeze({
  git: 'settings.git',
  ai: 'settings.ai',
  ui: 'settings.ui',
  privacy: 'settings.privacy',
  audit: 'audit.log'
});

export const DEFAULTS = Object.freeze({
  git: {
    branchTemplate: '{type}/{brandName}',
    commitTemplate: '{commitType}({scope}): [{issueKey}] {summary}',
    defaultType: 'feature',
    maxSummaryLength: 72
  },
  ai: {
    provider: 'openai',
    model: 'gpt-4.1-mini',
    apiKey: '',
    temperature: 0.2,
    providers: {
      openai: { model: 'gpt-4.1-mini', apiKey: '' },
      anthropic: { model: 'claude-3-5-haiku-latest', apiKey: '' },
      gemini: { model: 'gemini-2.5-flash', apiKey: '' }
    }
  },
  ui: { theme: 'system' },
  privacy: { mode: 'redact', includeDescription: true, includeComments: false, includeCustomFields: false, maskIssueKey: true, maskUsers: true, auditEnabled: true, auditRetentionDays: 30 },
  audit: { entries: [] }
});

export const AI_MODELS = Object.freeze({
  openai: ['gpt-4.1-mini', 'gpt-4.1', 'gpt-4o-mini'],
  anthropic: ['claude-3-5-haiku-latest', 'claude-3-7-sonnet-latest'],
  gemini: ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.5-pro']
});

export const AI_PROVIDERS = Object.freeze({
  openai: { label: 'OpenAI', defaultModel: 'gpt-4.1-mini' },
  anthropic: { label: 'Anthropic', defaultModel: 'claude-3-5-haiku-latest' },
  gemini: { label: 'Google Gemini', defaultModel: 'gemini-2.5-flash' }
});
