import { MESSAGE_TYPES } from '../shared/message-types.js';

chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch((error) => {
    console.warn('[Sindri Dev Assistant] Unable to configure side panel behavior.', error);
  });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof message.type !== 'string') {
    return false;
  }

  if (message.type === MESSAGE_TYPES.JIRA_ISSUE_UPDATED && isTrustedJiraUpdate(message, sender)) {
    // Forward the normalized context to extension pages (for example, Side Panel).
    chrome.runtime.sendMessage({
      type: MESSAGE_TYPES.JIRA_CONTEXT_UPDATED,
      payload: message.payload,
      tabId: sender.tab.id
    }).catch(() => {
      // No extension page is open. The next Side Panel open requests the current context.
    });
    return false;
  }

  if (message.type === MESSAGE_TYPES.GET_ACTIVE_ISSUE) {
    getActiveIssue().then(sendResponse).catch((error) => {
      sendResponse({ ok: false, error: error.message });
    });
    return true;
  }

  if (message.type === MESSAGE_TYPES.REFRESH_JIRA_CONTEXT) {
    refreshActiveIssue().then(sendResponse).catch((error) => {
      sendResponse({ ok: false, error: error.message });
    });
    return true;
  }

  return false;
});

async function getActiveIssue() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !isSupportedJiraUrl(tab.url)) {
    return { ok: false, reason: 'NOT_JIRA_ISSUE', tabId: tab?.id ?? null };
  }

  try {
    const response = await chrome.tabs.sendMessage(tab.id, {
      type: MESSAGE_TYPES.GET_JIRA_CONTEXT
    });
    return response?.ok ? { ...response, tabId: tab.id } : { ok: false, reason: 'CONTEXT_NOT_READY', tabId: tab.id };
  } catch {
    return { ok: false, reason: 'CONTENT_SCRIPT_UNAVAILABLE', tabId: tab.id };
  }
}

async function refreshActiveIssue() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !isSupportedJiraUrl(tab.url)) {
    return { ok: false, reason: 'NOT_JIRA_ISSUE', tabId: tab?.id ?? null };
  }

  try {
    const response = await chrome.tabs.sendMessage(tab.id, { type: MESSAGE_TYPES.REFRESH_JIRA_CONTEXT });
    return { ...response, tabId: tab.id };
  } catch {
    return { ok: false, reason: 'CONTENT_SCRIPT_UNAVAILABLE', tabId: tab.id };
  }
}

function isSupportedJiraUrl(url = '') {
  try {
    const parsedUrl = new URL(url);
    return parsedUrl.protocol === 'https:'
      && parsedUrl.hostname.endsWith('.atlassian.net')
      && /^\/(?:jira\/)?browse\/[A-Z][A-Z0-9_]+-\d+(?:\/|$)/i.test(parsedUrl.pathname);
  } catch {
    return false;
  }
}

function isTrustedJiraUpdate(message, sender) {
  const issue = message.payload;
  if (!sender.tab?.id || !isSupportedJiraUrl(sender.url || sender.tab.url)) return false;
  if (!issue || typeof issue !== 'object' || !/^[A-Z][A-Z0-9_]+-\d+$/i.test(issue.key || '')) return false;
  if (issue.source !== 'jira-dom' || typeof issue.summary !== 'string' || typeof issue.description !== 'string') return false;
  try {
    if (JSON.stringify(issue).length > 500_000) return false;
  } catch {
    return false;
  }
  return true;
}

