---
description: Mandatory test integrity and verification policy.
alwaysApply: true
---
- Tests express product requirements; do not alter them merely to make implementation pass.
- Add regression tests for every fixed defect.
- Test boundary values, failure paths, persistence interruption, and platform lifecycle.
- Use deterministic seeds for procedural generation tests.
- Core physics and level generation require numeric/property assertions, not snapshots alone.
- Test offline behavior on real target platforms.
- Visual QA must inspect actual running screenshots.
- Performance claims require measured evidence with device/build/test conditions.
