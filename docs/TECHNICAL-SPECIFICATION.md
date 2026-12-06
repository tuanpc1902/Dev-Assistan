# Technical Specification — Sindri Dev Assistant v1.0.0

## 1. Product scope

A personal Chrome Manifest V3 Side Panel extension that combines Jira DOM context, Git command generation and AI-assisted engineering workflows.

### In scope
- Detect standard Jira Cloud `/browse/ISSUE-123` routes.
- Read visible issue fields from the Jira page DOM using the user's existing browser login.
- Detect Jira SPA navigation and DOM changes.
- Display and copy normalized issue context.
- Generate Git branch names, commit messages, checkout, commit and push commands.
- Configure Git templates and defaults.
- Support OpenAI, Anthropic and Google Gemini.
- Generate requirement analysis, implementation plans, test scenarios and requirement reviews from Jira context.
- Store Git, AI and UI preferences locally.
- Support system/light/dark appearance.

### Out of scope
- Jira cookie extraction or storage.
- Jira API token authentication and REST API access.
- Jira issue mutations, workflow transitions and comments.
- Git command execution or local filesystem access.
- Jira page DOM integration without a backend.
- Automatic sending of Jira context to an AI provider.

## 2. Functional requirements

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-01 | Detect Jira issue | Detects supported issue key from active Jira Cloud `/browse/` URL. |
| FR-02 | Extract issue | Reads visible key, summary, description, type, status, priority, assignee, reporter and labels when available. |
| FR-03 | SPA updates | Updates context when Jira navigates to another issue or visible issue content changes. |
| FR-04 | Copy context | Copies normalized issue context as JSON. |
| FR-05 | Generate Git | Generates branch, checkout, commit message, commit command and push command. |
| FR-06 | Configure Git | Branch templates support `{type}`, `{issueKey}`, `{brandName}`, `{summary}`, `{scope}`; commit templates support `{commitType}`, `{issueKey}`, `{brandName}`, `{summary}`, `{scope}`. |
| FR-07 | Configure AI | Supports provider, model, API key and temperature settings. |
| FR-08 | AI tasks | Supports requirement analysis, implementation planning, test generation and requirement review. |
| FR-09 | User-initiated AI | Sends Jira context only after the user selects Generate. |
| FR-10 | Theme | Supports system, light and dark modes. |

## 3. Non-functional requirements

- Manifest V3; no remote executable JavaScript or `eval`.
- Service Worker must not depend on persistent in-memory state.
- No Jira cookies or Jira API tokens.
- AI provider errors are surfaced without logging API keys.
- External AI requests and clipboard operations are user initiated.
- Git commands are displayed as text and are never executed.
- Branch names are normalized to a conservative Git-safe character set. Windows CMD command generation rejects text that cannot be safely represented by its quoting rules.
- Least-privilege provider host permissions.
- Side Panel remains usable at narrow widths.

## 4. Settings model

```json
{
  "settings.git": {
    "branchTemplate": "{type}/{brandName}",
    "commitTemplate": "{commitType}({scope}): [{issueKey}] {summary}",
    "defaultType": "feature",
    "maxSummaryLength": 72
  },
  "settings.ai": {
    "provider": "openai",
    "model": "gpt-4.1-mini",
    "apiKey": "",
    "temperature": 0.2
  },
  "settings.ui": { "theme": "system" }
}
```

Preferences are stored in `chrome.storage.local`. API keys are stored in `chrome.storage.session`, held in memory, and cleared when the extension reloads or Chrome closes. Legacy keys are migrated to session storage and removed from local storage when settings are read.

Privacy redaction uses pattern matching as a best-effort filter; it does not guarantee removal of every secret or identifying detail.

## 5. AI provider contracts

- OpenAI: Chat Completions API.
- Anthropic: Messages API with direct-browser access header.
- Google Gemini: `generateContent` API.
- Provider adapter returns generated text or throws a normalized error.
- Requests time out after 90 seconds.

## 6. Verification

- `npm test` runs utility, Git generation and AI prompt-construction unit tests.
- JavaScript source files are checked with `node --check`.
- Manifest JSON and provider host permissions are validated.
- Live Jira DOM compatibility and live provider credentials must be verified in the user's Chrome/Jira environment.
