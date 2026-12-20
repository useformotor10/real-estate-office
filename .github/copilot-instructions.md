# REAL OFFICE Copilot / coding agent instructions

- Read `/AGENTS.md` and `/docs/AGENT-WORKFLOW.md` before making changes.
- Treat the current GitHub default branch as the source of truth; inspect relevant files and recent changes first.
- Translate the user's request into a business outcome and testable acceptance criteria before implementation.
- Prefer the smallest complete and maintainable change. Avoid speculative features and unnecessary abstractions.
- For every meaningful change, inspect, plan, implement, test, independently review, and report.
- Never claim tests, browser checks, API access, or deployment succeeded unless actually verified.
- Public repository: never commit secrets, real customer data, private documents, tokens, or service-role keys.
- Do not assume Naver Real Estate listing automation is available without verified official API or partner authorization.
- Add regression tests for defects when practical; record architectural decisions in `docs/DECISIONS.md` and work status in `docs/WORKLOG.md`.
- Do not store private chain-of-thought. Record concise decisions, evidence, test results, and unresolved risks.
