import { StorageService } from './storage.service.js';

export const AuditService = {
  async record(entry) {
    const privacy = await StorageService.get('privacy');
    if (privacy.auditEnabled === false) return;
    const audit = await StorageService.get('audit');
    const now = Date.now();
    const retentionDays = Math.max(1, Math.min(365, Number(privacy.auditRetentionDays) || 30));
    const cutoff = now - retentionDays * 24 * 60 * 60 * 1000;
    const safeEntry = { ...entry, issueKey: privacy.maskIssueKey ? '[REDACTED_ISSUE_KEY]' : (entry.issueKey || null) };
    const entries = [{ timestamp: now, ...safeEntry }, ...(audit.entries || [])]
      .filter(item => Number(item.timestamp) >= cutoff)
      .slice(0, 100);
    await StorageService.set('audit', { entries });
  },
  async list() {
    const privacy = await StorageService.get('privacy');
    const audit = await StorageService.get('audit');
    const cutoff = Date.now() - Math.max(1, Math.min(365, Number(privacy.auditRetentionDays) || 30)) * 24 * 60 * 60 * 1000;
    return (audit.entries || []).filter(item => Number(item.timestamp) >= cutoff);
  },
  async clear() { await StorageService.set('audit', { entries: [] }); }
};
