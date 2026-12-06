(function initializeJiraDomParser(global) {
  'use strict';

  const SELECTORS = Object.freeze({
    summary: ['[data-testid="issue.views.issue-base.foundation.summary.heading"]', '[data-testid*="summary"] h1', 'h1[data-testid]'],
    status: ['[data-testid="issue.views.issue-base.foundation.status.status-field-wrapper"]', '[data-testid*="status"] [role="button"]', '[data-testid*="status"]'],
    issueType: ['[data-testid="issue.views.issue-base.foundation.issue-type.issue-type-field"]', '[data-testid*="issue-type"]'],
    description: ['[data-testid="issue.views.field.rich-text.description"]', '[data-testid="issue.views.field.description"]', '[data-testid*="description"] [data-renderer-start-position]', '[data-testid*="description"] [contenteditable="false"]', '[data-testid*="description"] [contenteditable="true"]', '#description-val'],
    priority: ['[data-testid*="priority"]'], assignee: ['[data-testid*="assignee"]'], reporter: ['[data-testid*="reporter"]'],
    labels: ['[data-testid*="labels"]'], components: ['[data-testid*="components"]']
  });

  function extractIssueKey(url = global.location.href, doc = global.document) {
    try {
      const parsed = new URL(url);
      const match = parsed.pathname.match(/(?:^|\/)browse\/([A-Z][A-Z0-9_]+-\d+)(?:\/|$)/i);
      if (match) return match[1].toUpperCase();

      // Jira's SPA can render an issue while the browser URL is a non-/browse route.
      const candidates = [
        '[data-testid*="issue-key"]', '[data-testid*="issueKey"]',
        '[data-testid*="key-field"]', '[data-testid*="issue.views.issue-base.foundation.key"]'
      ];
      for (const selector of candidates) {
        const value = normalize(doc?.querySelector(selector)?.innerText || doc?.querySelector(selector)?.textContent || '');
        const keyMatch = value.match(/\b([A-Z][A-Z0-9_]+-\d+)\b/i);
        if (keyMatch) return keyMatch[1].toUpperCase();
      }
      const titleMatch = normalize(doc?.title || '').match(/\b([A-Z][A-Z0-9_]+-\d+)\b/i);
      if (titleMatch) return titleMatch[1].toUpperCase();
      const link = [...(doc?.querySelectorAll('a[href*="/browse/"]') || [])]
        .map(node => node.getAttribute('href') || '')
        .map(href => href.match(/\/browse\/([A-Z][A-Z0-9_]+-\d+)/i)?.[1])
        .find(Boolean);
      return link ? link.toUpperCase() : null;
    } catch { return null; }
  }

  function normalize(value) {
    return String(value || '').replace(/\u00a0/g, ' ').replace(/[\t\r ]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  }

  function cleanField(value, labels) {
    const text = normalize(value);
    const pattern = labels.join('|');
    return text.replace(new RegExp(`^(?:${pattern})\\s*:?\\s*`, 'i'), '').trim();
  }

  function query(doc, selector) { try { return doc.querySelector(selector); } catch { return null; } }

  function escapeHtml(value) {
    return String(value || '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
  }

  function readText(doc, selectors) {
    for (const selector of selectors) {
      const element = query(doc, selector);
      const value = normalize(element?.innerText || element?.textContent || '');
      if (value) return value;
    }
    return '';
  }

  function readRichText(doc, selectors) {
    for (const selector of selectors) {
      const element = query(doc, selector);
      if (!element) continue;
      const clone = element.cloneNode(true);
      clone.querySelectorAll('script, style, iframe, object, embed, form').forEach(node => node.remove());
      clone.querySelectorAll('*').forEach(node => {
        [...node.attributes].forEach(attribute => {
          if (node.tagName.toLowerCase() === 'a' && attribute.name === 'href' && /^https?:\/\//i.test(attribute.value)) return;
          node.removeAttribute(attribute.name);
        });
      });
      const fallbackText = normalize(element.innerText || element.textContent || '');
      if (/^(description|add description|no description)$/i.test(fallbackText)) continue;
      const html = clone.innerHTML.trim();
      // Ignore an empty Jira field shell; use visible text when Jira renders the
      // description outside the expected rich-text child element.
      if (html && fallbackText) return html;
      if (fallbackText) return `<p>${escapeHtml(fallbackText)}</p>`;
    }
    return '';
  }

  function readTokens(doc, selectors) {
    for (const selector of selectors) {
      const element = query(doc, selector);
      if (!element) continue;
      const nodes = [...element.querySelectorAll('[data-testid*="lozenge"], [data-testid*="option"], [role="option"], a, span')]
        .map(node => normalize(node.innerText || node.textContent)).filter(Boolean);
      const values = nodes.length ? nodes : normalize(element.innerText || element.textContent).split(/[\n,]+/).map(normalize).filter(Boolean);
      if (values.length) return [...new Set(values)];
    }
    return [];
  }

  function findLabeledValue(doc, labels) {
    const candidates = [...doc.querySelectorAll('label, dt, [data-testid*="field-label"], span, strong')];
    for (const label of candidates) {
      const labelValue = normalize(label.innerText || label.textContent).toLowerCase().replace(/:$/, '');
      if (!labels.includes(labelValue)) continue;
      const parent = label.closest('[data-testid*="field"]') || label.parentElement?.parentElement || label.parentElement;
      if (!parent || parent === label) continue;
      const clone = parent.cloneNode(true);
      clone.querySelectorAll('label, dt, [data-testid*="field-label"]').forEach(node => node.remove());
      const value = normalize(clone.innerText || clone.textContent);
      if (value) return value;
    }
    return '';
  }

  function readComments(doc) {
    const selectors = ['[data-testid*="comment-container"]', '[data-testid*="comment-item"]', '[data-testid*="issue.activity.comment"]'];
    for (const selector of selectors) {
      const nodes = [...doc.querySelectorAll(selector)];
      if (!nodes.length) continue;
      return nodes.slice(-20).filter(node => !node.matches('[contenteditable="true"], textarea, input')) .map(node => ({
        author: normalize(node.querySelector('[data-testid*="author"]')?.innerText || ''),
        body: normalize(node.querySelector('[data-testid*="content"], [data-testid*="body"]')?.innerText || node.innerText || ''),
        date: normalize(node.querySelector('time')?.getAttribute('datetime') || node.querySelector('time')?.innerText || '')
      })).filter(comment => comment.body && !/^add a comment(?: or press m)?$/i.test(comment.body) && !/^write a comment/i.test(comment.body));
    }
    return [];
  }

  function readCustomFields(doc) {
    const result = [];
    for (const row of doc.querySelectorAll('[data-testid*="issue-field"], [data-testid*="field-container"]')) {
      const name = normalize(row.querySelector('label, [data-testid*="field-label"], dt')?.innerText || '');
      const value = normalize(row.querySelector('[data-testid*="field-value"], dd, [data-testid*="value"]')?.innerText || '');
      if (name && value) result.push({ name, value });
    }
    return result.slice(0, 40);
  }

  function readDescriptionFallback(doc) {
    const heading = [...doc.querySelectorAll('h1, h2, h3, h4, [role="heading"], label')]
      .find(node => /^description:?$/i.test(normalize(node.innerText || node.textContent || '')));
    const region = heading?.closest('[data-testid*="field"], section, [role="group"]') || heading?.parentElement;
    if (!region) return '';
    const value = normalize(region.innerText || region.textContent || '').replace(/^description\s*:?[\s\n]*/i, '').trim();
    return /^(description|add description|no description)$/i.test(value) ? '' : value;
  }

  function readDevelopment(doc) {
    const heading = [...doc.querySelectorAll('h1, h2, h3, h4, [role="heading"]')]
      .find(node => normalize(node.innerText || node.textContent).toLowerCase() === 'development');
    if (!heading) return { commits: [], mergeRequests: [], builds: [] };
    const root = heading.closest('section, [data-testid*="development"]') || heading.parentElement?.parentElement || heading;
    const entries = [...root.querySelectorAll('a, [role="link"], li')]
      .map(node => ({
        text: normalize(node.innerText || node.textContent),
        url: safeHttpsUrl(node.href || node.getAttribute('href') || ''),
        author: normalize(node.querySelector('[data-testid*="author"], [data-testid*="user"]')?.innerText || ''),
        date: normalize(node.querySelector('time')?.getAttribute('datetime') || node.querySelector('time')?.innerText || ''),
        status: normalize(node.querySelector('[data-testid*="status"], [data-testid*="state"]')?.innerText || '')
      }))
      .filter(item => item.text && item.text.length < 500);
    const result = { commits: [], mergeRequests: [], builds: [] };
    for (const item of [...new Map(entries.map(entry => [`${entry.text}|${entry.url}`, entry])).values()]) {
      const value = `${item.text} ${item.url}`.toLowerCase();
      const target = value.includes('commit') || /[a-f0-9]{7,40}/i.test(item.text) ? result.commits
        : value.includes('merge') || value.includes('pull request') || value.includes('/pull/') || value.includes('/merge_requests/') ? result.mergeRequests
          : value.includes('build') || value.includes('pipeline') || value.includes('ci') ? result.builds : null;
      if (target && !target.some(existing => existing.text === item.text && existing.url === item.url)) target.push(item);
    }
    return result;
  }

  function safeHttpsUrl(value) {
    try {
      const url = new URL(value, global.location.href);
      return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
    } catch {
      return '';
    }
  }

  function parseIssue(doc = global.document, url = global.location.href) {
    const key = extractIssueKey(url, doc);
    if (!key) return null;
    const title = normalize(doc.title || '').replace(new RegExp('^' + key + '\\s*[-:]?\\s*', 'i'), '').replace(/\s+[-|]\s+Atlassian.*$/i, '');
    const summary = readText(doc, SELECTORS.summary) || title;
    const description = readText(doc, SELECTORS.description) || readDescriptionFallback(doc);
    const descriptionHtml = readRichText(doc, SELECTORS.description) || (description ? `<p>${escapeHtml(description)}</p>` : '');
    const acceptanceCriteria = findLabeledValue(doc, ['acceptance criteria', 'acceptance criterion']);
    const components = readTokens(doc, SELECTORS.components);
    const comments = readComments(doc);
    const development = readDevelopment(doc);
    const issue = {
      key, summary, description, descriptionHtml, status: cleanField(readText(doc, SELECTORS.status), ['status']), issueType: cleanField(readText(doc, SELECTORS.issueType), ['issue type', 'type']),
      priority: cleanField(readText(doc, SELECTORS.priority), ['priority']), assignee: cleanField(readText(doc, SELECTORS.assignee), ['assignee']), reporter: cleanField(readText(doc, SELECTORS.reporter), ['reporter']),
      labels: readTokens(doc, SELECTORS.labels), components, acceptanceCriteria, comments, customFields: readCustomFields(doc), development
    };
    const fields = {
      key: Boolean(key), summary: Boolean(summary), description: Boolean(description), status: Boolean(issue.status),
      issueType: Boolean(issue.issueType), priority: Boolean(issue.priority), assignee: Boolean(issue.assignee),
      reporter: Boolean(issue.reporter), acceptanceCriteria: Boolean(acceptanceCriteria), components: components.length > 0,
      comments: comments.length > 0
    };
    return {
      ...issue, diagnostics: { fields, missingFields: Object.keys(fields).filter(name => !fields[name]) },
      url: new URL('/browse/' + key, global.location.origin).href, source: 'jira-dom', extractedAt: Date.now()
    };
  }

  global.SindriJiraDomParser = Object.freeze({ extractIssueKey, parseIssue });
})(window);
