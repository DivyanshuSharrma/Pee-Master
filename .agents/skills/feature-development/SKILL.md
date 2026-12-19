---
name: feature-development
description: Implements an approved feature with tests, documentation, and regression verification.
---
# Feature Development

1. Run the pre-implementation procedure.
2. Confirm the requirement and acceptance criteria.
3. Design small modules; keep every source file below 300 LOC.
4. Implement domain logic before UI integration where appropriate.
5. Add meaningful unit, integration, and platform tests.
6. Keep configuration validated and centralized.
7. Run focused tests after each logical change.
8. Run typecheck, lint, static analysis, full relevant tests, coverage, and production build.
9. Inspect diff for scope creep, dead code, secrets, license issues, and user changes.
10. Update docs/changelog.
11. Report exact outcomes and unresolved risks. Do not claim completion if any required gate is unverified or failing.
