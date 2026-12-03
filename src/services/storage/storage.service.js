import { DEFAULTS, STORAGE_KEYS } from '../../core/constants.js';

export const StorageService = {
  async get(key) {
    const storageKey = STORAGE_KEYS[key];
    if (!storageKey) throw new Error(`Unknown settings key: ${key}`);
    const result = await chrome.storage.local.get(storageKey);
    return { ...DEFAULTS[key], ...(result[storageKey] || {}) };
  },
  async set(key, value) {
    const storageKey = STORAGE_KEYS[key];
    if (!storageKey) throw new Error(`Unknown settings key: ${key}`);
    await chrome.storage.local.set({ [storageKey]: { ...DEFAULTS[key], ...value } });
  },
  async getAll() {
    return Object.fromEntries(await Promise.all(Object.keys(STORAGE_KEYS).map(async key => [key, await this.get(key)])));
  }
};
