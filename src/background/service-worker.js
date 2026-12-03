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

  if (message.type === MESSAGE_TYPES.JIRA_ISSUE_UPDATED) {
    // Forward the normalized context to extension pages (for example, Side Panel).
    chrome.runtime.sendMessage({
      type: MESSAGE_TYPES.JIRA_CONTEXT_UPDATED,
      payload: message.payload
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
    return { ok: false, reason: 'NOT_JIRA_ISSUE' };
  }

  try {
    const response = await chrome.tabs.sendMessage(tab.id, {
      type: MESSAGE_TYPES.GET_JIRA_CONTEXT
    });
    return response?.ok ? response : { ok: false, reason: 'CONTEXT_NOT_READY' };
  } catch {
    return { ok: false, reason: 'CONTENT_SCRIPT_UNAVAILABLE' };
  }
}

async function refreshActiveIssue() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !isSupportedJiraUrl(tab.url)) {
    return { ok: false, reason: 'NOT_JIRA_ISSUE' };
  }

  try {
    await chrome.tabs.reload(tab.id);
    await waitForTabComplete(tab.id);
    for (let attempt = 0; attempt < 6; attempt += 1) {
      await new Promise(resolve => setTimeout(resolve, attempt === 0 ? 700 : 400));
      try {
        const response = await chrome.tabs.sendMessage(tab.id, { type: MESSAGE_TYPES.GET_JIRA_CONTEXT });
        if (response?.ok) return response;
      } catch {
        // The content script may still be initializing after the reload.
      }
    }
    return { ok: false, reason: 'REFRESH_FAILED' };
  } catch {
    return { ok: false, reason: 'CONTENT_SCRIPT_UNAVAILABLE' };
  }
}

function waitForTabComplete(tabId) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      chrome.tabs.onUpdated.removeListener(listener);
      resolve();
    };
    const listener = (updatedTabId, changeInfo) => {
      if (updatedTabId === tabId && changeInfo.status === 'complete') finish();
    };
    chrome.tabs.onUpdated.addListener(listener);
    setTimeout(finish, 10000);
  });
}

function isSupportedJiraUrl(url = '') {
  try {
    const parsedUrl = new URL(url);
    return parsedUrl.protocol === 'https:'
      && parsedUrl.hostname.endsWith('.atlassian.net')
      && /^\/jira\/browse\/[^/]+/.test(parsedUrl.pathname);
  } catch {
    return false;
  }
}

