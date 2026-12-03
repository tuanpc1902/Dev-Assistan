function valueOrFallback(value) {
  return value == null || String(value).trim() === '' ? '(Not provided)' : String(value).trim();
}

export const AIContextService = {
  buildPrompt({ issue, task, customTask = '', additionalContext = '' }) {
    if (!issue?.key) throw new Error('Open a Jira issue before generating an AI response.');

    const taskInstructions = {
      analyze: `Analyze this Jira issue as a senior software engineer. Return: (1) concise summary, (2) functional requirements, (3) business rules and validations, (4) frontend/backend/database/integration impact, (5) edge cases, (6) positive/negative/boundary test scenarios, (7) risks and open questions. Clearly distinguish facts from assumptions.`,
      implementation: `Create a practical implementation plan for this Jira issue. Break it into ordered tasks across frontend, backend, database, integration and testing where relevant. For each task include expected outcome and dependencies. Identify unclear requirements instead of inventing them.`,
      testcases: `Derive test cases for this Jira issue. Provide a table with ID, scenario, preconditions, steps, expected result and type (positive/negative/boundary). Cover validations, permissions, edge cases and regression risks. Do not invent unspecified business rules.`,
      review: `Review the requirements for ambiguity, inconsistency, missing acceptance criteria, data integrity risks, security concerns and operational edge cases. Rank findings by severity and provide concrete questions for Business/SA. Do not present assumptions as facts.`,
      'review-code': `Review the supplied code as a senior engineer. Identify correctness bugs, security risks, concurrency issues, error-handling gaps, maintainability concerns and missing tests. Prioritize findings by severity and cite the relevant code construct. Do not invent behavior that is not visible in the code.`,
      'improve-code': `Improve the supplied code while preserving its observable behavior. Propose concrete changes for readability, maintainability, typing, error handling and testability. Return a concise rationale and a copy-pastable revised implementation when enough code is provided.`,
      'refactor-code': `Refactor the supplied code into a clearer, more maintainable design without changing business behavior. Explain the boundaries, responsibilities and risks, then provide revised code where enough context is available.`,
      'optimize-code': `Analyze the supplied code for performance bottlenecks. Consider algorithmic complexity, database access, rendering, memory, network calls and unnecessary work as applicable. Propose measurable optimizations and explain trade-offs; do not optimize speculatively.`
    };
    if (task === 'other' && !String(customTask).trim()) throw new Error('Describe your custom AI request first.');
    const taskInstruction = task === 'other' ? String(customTask).trim() : (taskInstructions[task] || taskInstructions.analyze);

    const labels = Array.isArray(issue.labels) ? issue.labels.join(', ') : '';
    const components = Array.isArray(issue.components) ? issue.components.join(', ') : '';
    const comments = Array.isArray(issue.comments) ? issue.comments.map(comment => `${comment.author || 'Comment'}: ${comment.body}`).join('\n\n') : '';
    const customFields = Array.isArray(issue.customFields) ? issue.customFields.map(field => `${field.name}: ${field.value}`).join('\n') : '';
    const development = issue.development || {};
    const developmentSummary = [...(development.commits || []), ...(development.mergeRequests || []), ...(development.builds || [])].map(item => item.text).join('\n');
    return `${taskInstruction}

JIRA ISSUE CONTEXT
Key: ${valueOrFallback(issue.key)}
Type: ${valueOrFallback(issue.issueType || issue.type)}
Summary: ${valueOrFallback(issue.summary)}
Status: ${valueOrFallback(issue.status)}
Priority: ${valueOrFallback(issue.priority)}
Assignee: ${valueOrFallback(issue.assignee)}
Reporter: ${valueOrFallback(issue.reporter)}
Labels: ${valueOrFallback(labels)}
Components: ${valueOrFallback(components)}
Acceptance Criteria: ${valueOrFallback(issue.acceptanceCriteria)}
Custom Fields:\n${valueOrFallback(customFields)}\nComments (recent, page-visible):\n${valueOrFallback(comments)}\nDescription:
${valueOrFallback(issue.description)}
Development:\n${valueOrFallback(developmentSummary)}

Additional developer context:
${valueOrFallback(additionalContext)}

BRAND AND SHORT SUMMARY RULES
When the response needs brand_name or short_summary, derive brand_name from explicit platform/brand evidence in the Jira context (labels, components, markers, custom fields or requirements). Do not invent a brand and do not use a project marker blindly.
Derive short_summary as a concise rewritten summary of the actual business capability and behavior. Do not copy the Jira Summary verbatim and do not use the raw Summary as the default without revising it. If context is insufficient, state that clearly.

Respond in a clear, structured and professional way. Use a confident, formal and respectful tone with complete sentences; avoid curt, overly casual or unnecessarily hesitant wording. State conclusions directly when supported by context and identify only genuine missing information. Make the response easy to copy and paste. Be specific and pragmatic.`;
  }
};
