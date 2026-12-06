(function initializeJiraContent() {
  'use strict';

  const MESSAGE_TYPES = Object.freeze({
    JIRA_ISSUE_UPDATED: 'JIRA_ISSUE_UPDATED',
    GET_JIRA_CONTEXT: 'GET_JIRA_CONTEXT',
    REFRESH_JIRA_CONTEXT: 'REFRESH_JIRA_CONTEXT'
  });

  let currentContext = null;
  let scheduledParse = null;
  let lastSignature = '';
  let observer = null;

  function extractAndPublish(force = false) {
    const nextContext = window.SindriJiraDomParser?.parseIssue();
    if (!nextContext) {
      currentContext = null;
      lastSignature = '';
      return null;
    }

    const signature = JSON.stringify({
      key: nextContext.key,
      summary: nextContext.summary,
      description: nextContext.description,
      descriptionHtml: nextContext.descriptionHtml,
      status: nextContext.status,
      issueType: nextContext.issueType,
      priority: nextContext.priority,
      assignee: nextContext.assignee,
      reporter: nextContext.reporter,
      labels: nextContext.labels, acceptanceCriteria: nextContext.acceptanceCriteria, components: nextContext.components, comments: nextContext.comments, customFields: nextContext.customFields, development: nextContext.development
    });

    currentContext = nextContext;
    if (force || signature !== lastSignature) {
      lastSignature = signature;
      chrome.runtime.sendMessage({
        type: MESSAGE_TYPES.JIRA_ISSUE_UPDATED,
        payload: currentContext
      }).catch(() => {
        // The Side Panel may be closed; Background keeps no persistent issue state.
      });
    }
    return currentContext;
  }

  function scheduleParse(force = false) {
    if (scheduledParse) window.clearTimeout(scheduledParse);
    scheduledParse = window.setTimeout(() => extractAndPublish(force), 350);
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message || typeof message.type !== 'string') return false;

    if (message.type === MESSAGE_TYPES.GET_JIRA_CONTEXT) {
      const context = currentContext || extractAndPublish(true);
      sendResponse(context
        ? { ok: true, payload: context }
        : { ok: false, reason: 'ISSUE_NOT_DETECTED' });
      return false;
    }

    if (message.type === MESSAGE_TYPES.REFRESH_JIRA_CONTEXT) {
      // Give Jira's SPA a short window to finish rendering before parsing again.
      window.setTimeout(() => {
        const context = extractAndPublish(true);
        sendResponse(context
          ? { ok: true, payload: context }
          : { ok: false, reason: 'ISSUE_NOT_DETECTED' });
      }, 400);
      return true;
    }

    return false;
  });

  function startObserver() {
    if (!document.body || observer) return;
    observer = new MutationObserver(() => scheduleParse(false));
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  // Jira Cloud navigation is SPA-based; observing DOM changes catches most issue transitions.
  // A lightweight URL check covers route changes that produce very few DOM mutations.
  let lastUrl = window.location.href;
  window.setInterval(() => {
    if (window.location.href !== lastUrl) {
      lastUrl = window.location.href;
      scheduleParse(true);
    }
  }, 700);

  startObserver();
  extractAndPublish(true);
})();
