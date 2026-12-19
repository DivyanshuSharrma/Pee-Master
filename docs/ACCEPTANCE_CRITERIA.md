# Acceptance Criteria

## Gameplay
- Player can adjust angle and pressure using supported input modes.
- Preview trajectory and launched result share the same simulation logic.
- Success/failure is deterministic for a given simulation version and input.
- Pause, resume, restart, and scene transitions behave correctly.

## Progression
- Completing a level awards a deterministic reward breakdown.
- Reward transaction cannot be applied twice by repeated input.
- Unlock purchase validates balance and persists atomically.
- Unlocked items remain unlocked after app restart.
- Save migration preserves supported prior data.

## Procedural levels
- Same seed + generator version returns same level.
- Every level shown to the player passes solvability validation.
- Generator has bounded retries and valid fallback.
- Difficulty progression is controlled over rolling windows.
- Regression seed corpus remains valid.

## Web
- Game runs in supported desktop and mobile browsers.
- Landscape layout adapts without stretching/cropping critical controls.
- After first successful cache population, offline reload works for core gameplay.
- No required network call occurs during core gameplay.

## Android
- Release APK installs on supported Android versions.
- Cold start and full core loop work in airplane mode.
- Orientation remains landscape.
- Pause/resume and Android back behavior are predictable.
- APK is signed; signing identity is retained securely for updates.

## Quality
- Agreed line/branch coverage gates pass with meaningful tests.
- No known critical/high-severity defects.
- No console errors in core flows.
- Visual regression checks pass.
- Performance report exists for named reference devices.
- Documentation and release notes match shipped behavior.
