---
name: production-audit
description: Independent deep audit before milestone or release acceptance.
---
# Production Audit

Audit independently; do not rely on the implementer's summary.

1. Read AGENTS.md, rules, PRD, acceptance criteria, architecture, and changed specifications.
2. Inspect complete diff and relevant surrounding modules.
3. Trace critical user flows and error paths.
4. Check source LOC, boundaries, dependency graph, magic numbers, duplicate logic, and dead code.
5. Verify test quality, coverage thresholds, regression tests, and test integrity.
6. Check save migration, corruption recovery, and interrupted writes where relevant.
7. Verify offline requirements on the actual platform.
8. Inspect screenshots for UI changes and profile performance claims.
9. Verify licenses, secrets handling, and release safety.
10. Return findings by severity with evidence and root-cause remediation. A clean audit must state what was actually checked and what remains unverified.
