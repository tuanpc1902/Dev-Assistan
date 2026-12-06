# Sindri Dev Assistant

Chrome Extension (Manifest V3) for Jira issue context, Git command generation and AI-assisted engineering workflows.

## Features in v1.0.0

### Jira Issue Context
- Detects Jira Cloud issue URLs under both `/browse/ISSUE-123` and `/jira/browse/ISSUE-123` on `*.atlassian.net`.
- Reads rendered Jira page DOM using the user's existing browser login.
- Extracts Issue Key, Summary, Description, Status, Issue Type, Priority, Assignee, Reporter and Labels when present in the DOM.
- Detects Jira SPA navigation and DOM changes.
- Displays the normalized issue context in Chrome Side Panel.
- Refreshes and copies issue context as JSON.

### Git Assistant
- Generates branch names from Jira Issue Key and Summary.
- Generates a short Jira-key-prefixed `brand_name` locally from the issue summary, without an AI provider; the same value is used in the default branch name.
- Generates commit messages and copy-ready checkout, commit and push commands.
- Supports feature, fix, hotfix, refactor, chore, docs and test types.
- Supports configurable branch/commit templates and summary slug length.
- Supports optional scope through `{scope}` in a custom template.
- Sanitizes generated branch names and quotes generated PowerShell/Bash arguments. Windows CMD generation refuses commit text containing quotes, `%`, `!`, `^` or control characters instead of emitting a potentially unsafe command.

### AI Assistant
- Supports OpenAI, Anthropic and Google Gemini API providers.
- Uses the currently loaded Jira issue as prompt context.
- Includes requirement analysis, implementation plan, test scenario generation and requirements review templates.
- Supports additional developer context and configurable model/temperature.
- Displays and copies the generated response.

### Settings
- Configurable Git conventions.
- Configurable AI provider, model, API key and temperature.
- Light, dark and system appearance modes.
- Preferences stored in `chrome.storage.local`; provider API keys are held in `chrome.storage.session` and cleared when the extension reloads or Chrome closes.

## Requirements
- Google Chrome 116 or newer.
- Jira Cloud site under `*.atlassian.net`.
- Node.js 20+ only if you want to run the automated unit tests. Node/npm are not required to install or run the extension.
- An API key from the selected AI provider to use AI Assistant.

## Install locally
1. Extract the project folder.
2. Open `chrome://extensions`.
3. Enable **Developer mode**.
4. Select **Load unpacked**.
5. Choose the `sindri-dev-assistant` folder containing `manifest.json`.
6. Open or reload a Jira issue tab.
7. Click the Sindri Dev Assistant extension icon to open Side Panel.

After modifying source files, click **Reload** on `chrome://extensions`, then reload the Jira tab so Chrome injects the updated content script.

## Usage

### Issue tab
- Open a Jira issue in the active tab.
- The extension reads visible issue fields from the page DOM.
- Use **Refresh** if Jira has not finished rendering.
- Use **Copy issue context** to copy the normalized JSON.

### Git tab
- Requires a Jira issue to be loaded.
- Choose a commit type and optional scope.
- Generate commands and copy individual commands or the full command sequence.
- Review commands before running them in your terminal. The extension does not execute Git commands.

### AI Assistant tab
- Open **Settings** and select an AI provider.
- Enter an API key and choose a model.
- Save settings, return to AI Assistant and select a task.
- Add optional developer context and generate a response.

### Settings tab
- Branch template placeholders: `{type}`, `{issueKey}`, `{brandName}`, `{summary}`, `{scope}`.
- Commit template placeholders: `{commitType}`, `{issueKey}`, `{brandName}`, `{summary}`, `{scope}`. The default format is `{commitType}({scope}): [{issueKey}] {summary}`; `feature` maps to `feat`.
- AI key is kept in extension session memory and sent directly to the chosen AI provider when a generation request is made. It is cleared when the extension reloads or Chrome closes; it is not sent to Jira or a Sindri service.

## Security and privacy model
- The extension reads rendered Jira DOM only.
- It does **not** read, extract, transmit or store Jira session cookies.
- It does not use Jira API tokens or Basic authentication.
- It does not modify Jira issues, transition workflow states or post comments.
- AI prompts are sent directly from the extension to the selected AI provider only after the user clicks Generate.
- Jira issue descriptions and additional context may contain confidential company information. Review your organization's AI/data policy before sending issue context to an external provider.
- Redaction is pattern-based and cannot guarantee that every secret or identifying detail is removed. Review the prompt context before sending it.
- API keys use `chrome.storage.session`, which keeps them in memory rather than persisting them to disk. The key is still available to the extension while active; clear it before sharing an unlocked browser session.
- Git commands are generated as text only; the extension never runs shell commands.

## Automated tests

```bash
npm test
```

The test suite covers utility functions, prompt construction and Git command generation. It does not replace an end-to-end test against your company's Jira Cloud DOM or live AI provider APIs.

## Project structure

```text
sindri-dev-assistant/
├── manifest.json
├── src/
│   ├── background/
│   │   └── service-worker.js
│   ├── content/jira/
│   │   ├── jira-content.js
│   │   └── jira-dom-parser.js
│   ├── core/constants.js
│   ├── services/
│   │   ├── ai/
│   │   │   ├── ai-context.service.js
│   │   │   └── ai-provider.js
│   │   ├── git/git-command.service.js
│   │   └── storage/storage.service.js
│   ├── shared/message-types.js
│   ├── sidepanel/
│   │   ├── sidepanel.html
│   │   └── sidepanel.js
│   ├── styles/app.css
│   └── utils/format.util.js
└── tests/
    └── unit/
```

## Known limitations
1. Jira DOM selectors and layouts can change; the parser supports `/browse/` and `/jira/browse/` issue routes on `*.atlassian.net`.
2. Acceptance criteria, components, page-visible comments and selected custom fields are best-effort; attachments and issue history are not extracted.
3. The Side Panel uses the active browser tab as its Jira context.
4. AI availability, model access and pricing depend on the provider account and its API terms.
5. The extension has not been runtime-validated against every Jira Cloud layout or live provider account. Run local tests and verify in your environment before relying on it for production work.


## v0.3.0 – Advanced Jira Context & Jira Development View

- Extracts acceptance criteria, components, recent page-visible comments (up to 20), selected custom fields and field-level diagnostics when available.
- AI prompt context can include the extracted Jira fields, subject to the Privacy & Audit settings.
- Development view best-effort reads the Jira Development section and separates commits, merge requests and builds.
- Git support generates copy-ready commands only. The extension does not access local repositories or create branches.
