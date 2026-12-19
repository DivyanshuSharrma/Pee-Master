---
description: Mandatory engineering quality, file size, and completion rules.
alwaysApply: true
---
- Every source-code file must be strictly under 300 LOC.
- No God files/classes, unexplained magic numbers, duplicated logic, dead code, placeholder implementations, or fake completion.
- Prefer small cohesive modules and explicit interfaces.
- Fix root causes; never bypass validation or weaken tests.
- Never delete, skip, mute, or trivialize tests to get green.
- Target at least 95% line and 90% branch coverage for measured production logic with meaningful assertions.
- Document and review any coverage exclusion.
- Run focused tests, full relevant tests, typecheck, lint, build, and static analysis as applicable.
- Report exact commands and results; do not claim unrun checks passed.
