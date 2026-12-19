# Repository Agent Contract

You are working on PEE MASTER. This file is the mandatory entry point for every agent and every task.

## Before any work
1. Read this file completely.
2. Read `docs/PRODUCT_DECISIONS.md`, then the relevant sections of `docs/PRD.md`, `docs/ARCHITECTURE.md`, and applicable specifications.
3. Inspect the existing repository state, package scripts, tests, and git diff before changing anything.
4. Identify applicable rules in `.agents/rules/` and load the relevant skill in `.agents/skills/`.
5. Produce a concise implementation plan with affected files, risks, tests, and acceptance criteria. Wait for approval for scope changes, destructive operations, dependency additions, releases, commits, or pushes.

## Non-negotiable engineering rules
- Every source-code file must remain strictly below 300 lines. Documentation, generated files, lockfiles, and configuration are excluded. Prefer smaller cohesive modules.
- No God files, God objects, oversized components, circular dependencies, duplicated business logic, unexplained magic numbers, dead code, TODO-based fake completion, or placeholder production data.
- No paid APIs, paid assets, subscriptions, hosted databases, or mandatory cloud services. Ask before introducing any cost or license obligation.
- Core gameplay must work offline after the app/site assets are available locally.
- Do not weaken, skip, delete, mute, or rewrite meaningful tests merely to obtain a green run. Fix implementation defects at their root cause.
- Minimum quality gate: 95% line coverage and 90% branch coverage for the measured production logic, with meaningful assertions. Exclude generated code and purely declarative assets only through a documented, reviewed coverage configuration. Do not game coverage by trivial tests.
- Do not claim a task is complete unless implementation, relevant tests, audits, documentation, and regression checks have actually passed. State blockers honestly.
- Do not silently change approved UX, game rules, physics, level-generation constraints, save formats, or product scope.
- Avoid hardcoded gameplay tuning values in implementation; use typed, validated configuration with documented defaults.
- Preserve backward compatibility of local save data or provide a tested migration.
- Keep dependencies minimal; justify each new dependency and verify its license, maintenance status, bundle impact, and offline suitability.
- No network request may be required to start or complete core gameplay.
- No analytics, telemetry, ads, trackers, or remote fonts in the offline MVP.
- Never expose secrets, signing keys, personal data, or local machine paths in committed files or reports.
- Do not commit, push, publish, release, sign, or deploy without explicit user approval.

## Definition of done
A task is complete only when:
1. Acceptance criteria are mapped to implementation.
2. Relevant unit, integration, and end-to-end tests pass.
3. Coverage gates pass or an explicit, evidence-backed exception is approved.
4. Static analysis, typecheck, lint, and build pass where applicable.
5. Performance and visual regression checks pass for affected areas.
6. Accessibility and input modes are checked where relevant.
7. Documentation and changelog are updated.
8. Final diff is reviewed for scope creep, security, licensing, and regressions.
9. Report includes changed files, commands run, exact results, residual risks, and any unverified items.

## Product integrity
The experience is fictional, stylized, non-sexual bathroom slapstick. Do not introduce graphic bodily-fluid detail, sexual framing, humiliation of real people, or offensive stereotypes. Keep humor playful and suitable for a broad casual-game audience.

## Scope control
If the request conflicts with the PRD or a locked decision, stop and explain the conflict. Do not infer approval from silence. Record approved changes in `docs/PRODUCT_DECISIONS.md` and the relevant specification before implementation.
