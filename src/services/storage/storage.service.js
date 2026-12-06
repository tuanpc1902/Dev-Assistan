import { DEFAULTS, STORAGE_KEYS } from '../../core/constants.js';

const AI_SESSION_KEYS = 'settings.ai.keys';

async function getAiSettings(storageKey) {
  const [localResult, sessionResult] = await Promise.all([
    chrome.storage.local.get(storageKey),
    chrome.storage.session.get(AI_SESSION_KEYS)
  ]);
  const stored = localResult[storageKey] || {};
  const storedProfiles = stored.providers && typeof stored.providers === 'object' ? stored.providers : {};
  const apiKeys = { ...(sessionResult[AI_SESSION_KEYS] || {}) };
  let migrated = false;

  for (const [provider, profile] of Object.entries(storedProfiles)) {
    const legacyKey = typeof profile?.apiKey === 'string' ? profile.apiKey.trim() : '';
    if (legacyKey) {
      if (!apiKeys[provider]) apiKeys[provider] = legacyKey;
      migrated = true;
    }
  }
  const legacyActiveKey = typeof stored.apiKey === 'string' ? stored.apiKey.trim() : '';
  if (legacyActiveKey) {
    if (!apiKeys[stored.provider]) apiKeys[stored.provider] = legacyActiveKey;
    migrated = true;
  }

  if (migrated) {
    await chrome.storage.session.set({ [AI_SESSION_KEYS]: apiKeys });
    const safeProfiles = Object.fromEntries(Object.entries(storedProfiles).map(([provider, profile]) => {
      const { apiKey: _apiKey, ...safeProfile } = profile || {};
      return [provider, safeProfile];
    }));
    const { apiKey: _apiKey, ...safeSettings } = stored;
    await chrome.storage.local.set({ [storageKey]: { ...safeSettings, providers: safeProfiles } });
  }

  const settings = { ...DEFAULTS.ai, ...stored };
  const profiles = { ...DEFAULTS.ai.providers, ...storedProfiles };
  for (const [provider, profile] of Object.entries(profiles)) {
    profiles[provider] = { ...profile, apiKey: apiKeys[provider] || '' };
  }
  return {
    ...settings,
    apiKey: apiKeys[settings.provider] || '',
    providers: profiles
  };
}

async function setAiSettings(storageKey, value) {
  const sessionResult = await chrome.storage.session.get(AI_SESSION_KEYS);
  const apiKeys = { ...(sessionResult[AI_SESSION_KEYS] || {}) };
  const profiles = value.providers && typeof value.providers === 'object' ? value.providers : {};

  for (const [provider, profile] of Object.entries(profiles)) {
    const apiKey = typeof profile?.apiKey === 'string' ? profile.apiKey.trim() : '';
    if (apiKey) apiKeys[provider] = apiKey;
    else delete apiKeys[provider];
  }
  const activeApiKey = typeof value.apiKey === 'string' ? value.apiKey.trim() : '';
  if (activeApiKey) apiKeys[value.provider] = activeApiKey;

  await chrome.storage.session.set({ [AI_SESSION_KEYS]: apiKeys });
  const safeProfiles = Object.fromEntries(Object.entries(profiles).map(([provider, profile]) => {
    const { apiKey: _apiKey, ...safeProfile } = profile || {};
    return [provider, safeProfile];
  }));
  const { apiKey: _apiKey, ...safeSettings } = { ...DEFAULTS.ai, ...value };
  await chrome.storage.local.set({ [storageKey]: { ...safeSettings, providers: safeProfiles } });
}

export const StorageService = {
  async get(key) {
    const storageKey = STORAGE_KEYS[key];
    if (!storageKey) throw new Error(`Unknown settings key: ${key}`);
    if (key === 'ai') return getAiSettings(storageKey);
    const result = await chrome.storage.local.get(storageKey);
    const stored = result[storageKey] || {};
    const settings = { ...DEFAULTS[key], ...stored };
    if (key === 'git') {
      let migrated = false;
      if (['feature/{issueKey}-{summary}', '{type}/{issueKey}-{summary}'].includes(stored.branchTemplate)) {
        settings.branchTemplate = DEFAULTS.git.branchTemplate;
        migrated = true;
      }
      if (stored.commitTemplate === 'feat({issueKey}): {summary}') {
        settings.commitTemplate = DEFAULTS.git.commitTemplate;
        migrated = true;
      }
      if (migrated) await chrome.storage.local.set({ [storageKey]: settings });
    }
    return settings;
  },
  async set(key, value) {
    const storageKey = STORAGE_KEYS[key];
    if (!storageKey) throw new Error(`Unknown settings key: ${key}`);
    if (key === 'ai') return setAiSettings(storageKey, value);
    await chrome.storage.local.set({ [storageKey]: { ...DEFAULTS[key], ...value } });
  },
  async getAll() {
    return Object.fromEntries(await Promise.all(Object.keys(STORAGE_KEYS).map(async key => [key, await this.get(key)])));
  }
};
