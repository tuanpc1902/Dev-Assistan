# Sindri Dev Assistant Roadmap

## v0.1.0 — Jira Context Foundation
- [x] Manifest V3 and Chrome Side Panel
- [x] Jira Cloud issue URL detection
- [x] DOM-based issue context extraction
- [x] SPA navigation and DOM change observation
- [x] Light/dark appearance foundation

## v0.2.0 — Developer Assistant MVP
- [x] Issue context UI and JSON copy
- [x] Git branch and commit command generation
- [x] Configurable Git conventions
- [x] OpenAI, Anthropic and Gemini provider adapters
- [x] Jira-context-aware AI prompt templates
- [x] AI provider settings and local storage
- [x] Unit tests for utilities, Git generation and prompt construction

## v0.3.0 — Jira Context Quality
- [ ] Validate parser against the company's Jira DOM
- [ ] Improve field-level extraction diagnostics
- [ ] Add acceptance criteria and selected custom fields
- [x] Extract page-visible comments; send them to AI only when the user enables comment context and starts generation
- [ ] Add parser fixtures from sanitized Jira DOM snapshots

## v0.4.0 — Developer Workflow
- [ ] Prompt template editor
- [ ] Save/export generated AI responses
- [ ] Git branch naming presets per repository/project

## Future
- [ ] OAuth-based Jira REST API integration, if authorized and required
- [ ] Optional Java Spring Boot backend for centrally managed secrets/configuration
- [ ] More AI providers and compatible custom endpoints
