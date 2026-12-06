# Architecture — Sindri Dev Assistant

## Goals

1. Deliver a personal Chrome extension without a mandatory backend.
2. Keep UI, application services, integrations and persistence separate.
3. Reuse one normalized Jira issue context across Git and AI features.
4. Require explicit user actions for external AI requests and command copying.

## Runtime topology

- **Side Panel:** application UI and orchestration for Issue, Git, AI and Settings tabs.
- **Jira Content Script:** reads visible Jira issue fields from the rendered page DOM and observes SPA navigation/DOM updates.
- **Service Worker:** message router between content scripts and extension pages; no durable in-memory state is assumed.
- **Services:** Jira context consumers, Git command generation, AI provider adapters and storage abstraction.
- **Chrome Storage:** local settings persistence.

## Dependency direction

`Side Panel → application services → provider/storage adapters`

Services must not import UI modules. Provider-specific request/response mapping stays inside `ai-provider.js`. The Jira parser is isolated from Git and AI services; those services consume only the normalized issue object.

## Jira data flow

1. User signs in to Jira through the normal Chrome browser session.
2. User opens `/browse/ISSUE-123`.
3. Content Script extracts visible fields from the rendered DOM.
4. Content Script sends `JIRA_ISSUE_UPDATED` to the Service Worker.
5. Service Worker forwards a distinct `JIRA_CONTEXT_UPDATED` event to extension pages.
6. Side Panel renders the issue and exposes it to Git/AI workflows.

The extension does not extract or persist Jira cookies and does not use Jira API tokens in this MVP.

## Git data flow

1. User selects a Git type and optional scope.
2. `GitCommandService` reads local templates and the current normalized Jira issue.
3. Service returns branch, commit text and shell command strings.
4. Side Panel renders copy controls. It never executes commands.

## AI data flow

1. User selects an AI task and adds optional developer context.
2. `AIContextService` builds a prompt from the current Jira context.
3. `AIProvider` loads provider configuration from local extension storage.
4. The selected adapter sends the prompt directly to OpenAI, Anthropic or Gemini.
5. Side Panel renders and can copy the response.

No AI request is made until the user clicks Generate. Jira context can contain confidential information; users must follow company AI/data policies.

## Security boundaries

- No Jira cookie access or storage.
- No Jira API token or Basic authentication.
- AI API keys are stored in `chrome.storage.session` and cleared when the extension reloads or Chrome closes; ordinary preferences remain in `chrome.storage.local`.
- Privacy redaction is pattern-based and best-effort; users must review data before sending it to a provider.
- Provider API keys and Jira context are sent only to the selected AI provider when the user initiates generation.
- No remote executable scripts, `eval`, Git execution or Jira write operations.

## Future extension points

- Add OAuth 2.0 3LO only if authorized Jira REST API access is required.
- Add a Java Spring Boot backend if centralized secrets, audit or team-wide configuration becomes necessary.
- Add a Native Messaging Host behind an explicit Git execution capability if local repository access is later required.
