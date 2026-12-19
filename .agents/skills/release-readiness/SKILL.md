---
name: release-readiness
description: Verifies Web and Android release candidates without publishing automatically.
---
# Release Readiness

1. Read release, security, performance, testing, and platform requirements.
2. Confirm version, changelog, dependency lock, and reproducible build commands.
3. Run all tests, coverage, lint, typecheck, static analysis, and production builds.
4. Verify Web cache/offline behavior after first successful asset load.
5. Verify Android signed APK installation, airplane-mode cold start, orientation, lifecycle, and back behavior.
6. Verify signing key is not in repository and update identity is preserved.
7. Produce checksum, artifact metadata, test report, known issues, and rollback notes.
8. Do not publish, upload, sign with an unapproved key, or deploy without explicit user approval.
