# Product Requirements Document — PEE MASTER

Version: 0.1.0 | Status: Approved concept baseline; detailed balancing remains to be validated.

## 1. Product summary
PEE MASTER is a humorous, stylized, landscape arcade game for Web and Android. The player controls a fictional cartoon character and solves aiming challenges by tuning direction and pressure to guide a fictional stream toward a toilet target. Levels add obstacles, moving elements, environmental modifiers, time pressure, and playful surprise events. The game is offline-first and uses one shared game codebase.

## 2. Vision
Deliver a polished, instantly understandable, highly replayable casual arcade game with responsive controls, fair physics, surprising level variety, and satisfying progression—without paid infrastructure or mandatory online services.

## 3. Goals
- Deliver a responsive 60 FPS target on agreed reference devices.
- Make core play usable without an internet connection.
- Share gameplay logic across Web and Android.
- Provide effectively unbounded progression through validated procedural level generation.
- Reward skill and completion speed without making the game pay-to-win.
- Establish a distinctive, intentionally art-directed visual and audio identity.
- Preserve player progress reliably on-device.

## 4. Non-goals for MVP
- Multiplayer, online leaderboards, accounts, cloud saves, cross-device sync.
- Ads, in-app purchases, paid currency, subscriptions, or telemetry.
- User-generated levels or social sharing.
- 3D realism or graphic bodily-fluid simulation.
- Portrait-first layout.
- Guaranteed compatibility with every device/browser.
- Play Store publication as a release prerequisite; direct APK distribution is supported.

## 5. Target players and use context
Casual players who enjoy short-session physics/aiming games, slapstick humor, unlockable cosmetics, and increasingly challenging levels. Typical sessions should support quick play on a phone in landscape orientation and browser play on desktop.

## 6. Core game loop
1. Show a clear level objective and target.
2. Player adjusts aim angle and pressure using touch, mouse, or supported keyboard controls.
3. Preview/trajectory feedback communicates the likely result without solving the level automatically.
4. Player launches the attempt.
5. The game simulates the shot, collisions, target contact, and outcome.
6. On success, calculate score and coins from time, accuracy, attempt count, and optional challenge bonuses.
7. Show a concise result state, reward, and next-level action.
8. Save progress locally before transitioning.

## 7. Controls and input
- Android: touch-first controls with large, reachable controls in landscape.
- Web: mouse and keyboard; touch input supported for touchscreen browsers.
- Angle and pressure must have clear ranges, visible current values, and predictable response.
- Inputs must be sampled and applied without noticeable delay.
- Provide pause, resume, restart, and settings access.
- Avoid requiring simultaneous multi-finger gestures for basic play.
- Provide optional sensitivity and sound settings.

## 8. Aiming and simulation requirements
- Use a deterministic, documented simulation model suitable for arcade play, not a biological or graphic fluid model.
- Angle and pressure are the primary player-controlled variables.
- Gravity, travel distance, target geometry, and obstacle collisions influence the result.
- Preview trajectory and actual simulation must use the same underlying parameters and collision rules.
- Fixed-step simulation is preferred for reproducibility; rendering may interpolate.
- Define explicit tolerances for target success, collision, and edge cases.
- Handle pause/resume, app backgrounding, and low frame rate without physics jumps.
- Tuning constants belong in validated configuration, not scattered magic numbers.

## 9. Level and progression requirements
- Support an unbounded level index at the product level, subject to device numeric and storage limits.
- Generate levels from a deterministic seed derived from a versioned generation scheme and level index.
- Each generated level must pass solvability validation before being presented.
- Never increase difficulty solely by arbitrary randomization.
- Difficulty dimensions include target size/location, distance, obstacle count/type, motion, timing, and allowed setup space.
- Introduce mechanics gradually; combine only mechanics already taught.
- Use difficulty bands and controlled variation to prevent unfair spikes.
- If generation fails validation, retry with bounded attempts, then fall back to a known-valid template. Never trap the player.
- Preserve the generation version in save data so old levels remain reproducible where required.

## 10. Obstacles and events
Potential obstacle families: static blockers, moving barriers, rotating elements, bouncy surfaces, temporary gates, target movement, wind-like environmental modifiers, and timed hazards. Each obstacle must have clear visual language, predictable rules, and a tutorial introduction before complex combinations.

Funny events may include a character slipping, a door knock, a cat interrupting, an exaggerated celebration, or a harmless surprise animation. Events must not obscure controls, invalidate a fair attempt, or block progression.

## 11. Characters and cosmetics
- Provide a free default character.
- Unlock additional fictional characters and cosmetic variations through earned coins.
- Character selection must clearly show locked/unlocked state, cost, and preview.
- Cosmetics must not create unfair gameplay advantages in MVP.
- Unlock purchases must be atomic and saved reliably; prevent double-spend through duplicate taps or interrupted transitions.
- Character names and visual designs must be original and respectful.

## 12. Coins, score, and rewards
- Earn coins for level completion.
- Reward calculation may consider completion time, attempts, accuracy, and optional objectives.
- Use a transparent, capped reward formula; no hidden random reward manipulation.
- Show reward breakdown.
- Persist currency changes atomically with unlock transactions.
- No real-money currency or purchase flow in MVP.
- Balancing values must be centralized and testable.

## 13. Game modes
MVP: progressive level mode. A later approved release may add a time-attack or chaos mode. Do not implement unapproved modes as scope creep.

## 14. UX and visual design
- Landscape-first, reference canvas 16:9; adapt to actual landscape aspect ratios without cropping critical controls.
- Establish a distinctive art direction, typography, spacing, iconography, motion language, and sound palette.
- Avoid generic dashboard patterns, gratuitous gradients/glass effects, stock-looking illustrations, visual clutter, and inconsistent rounded-card usage.
- Prioritize legibility, clear hierarchy, immediate feedback, and consistent interaction affordances.
- Menus and HUD must remain readable on small landscape phones.
- Respect system safe areas and cutouts.
- Include reduced-motion and audio controls where practical.
- Never use visual deception or claim that detector scores prove human authorship.

## 15. Offline-first requirements
- Core gameplay, level generation, rewards, unlocks, settings, and local progress work offline.
- All required MVP assets are packaged or cached for local use.
- No remote font, analytics, ad, or API request may block startup or gameplay.
- Web: first visit requires network; after required assets are cached, offline relaunch should work through a service worker/cache strategy. Do not describe first-ever web visit as offline-capable.
- Android: APK contains required game assets; airplane-mode cold start and gameplay must work.
- Handle storage quota errors, corrupted saves, and interrupted writes gracefully.
- Provide a local save schema version and migrations.

## 16. Web requirements
- Responsive landscape game canvas.
- Keyboard, mouse, and touchscreen input.
- Installability is optional; PWA is not a required product format.
- Cache versioned assets and provide a clear update strategy.
- Deploy static files to a free static host, subject to current plan limits and terms.
- Do not assume GitHub Pages is suitable for every future custom-domain or traffic requirement.

## 17. Android requirements
- Package the shared web game in a native Android shell using Capacitor.
- Produce a signed release APK for direct download.
- Keep the signing key securely backed up and never commit it.
- Website download page must identify version, file size, release notes, and checksum.
- User may need to permit installation from the browser/file manager.
- Provide safe update instructions; Android package ID and signing identity must remain stable.
- Test on physical Android devices, including offline cold start, pause/resume, audio focus, orientation lock, and back-button behavior.

## 18. Performance and responsiveness
Initial targets, to be validated and adjusted using reference hardware:
- 60 FPS target on agreed mid-range reference devices; graceful degradation on lower-end devices.
- Input-to-visible-feedback target below 50 ms under normal load.
- UI action feedback target below 100 ms.
- Initial interactive load target below 3 seconds on a defined warm/cold test profile; report network and device conditions.
- Fixed simulation step with bounded catch-up; no unbounded update loops.
- Avoid per-frame allocations in hot paths where measurable.
- Pool frequently created transient effects where profiling justifies it.
- Keep bundle and asset budgets explicit in `PERFORMANCE_BUDGET.md`.
- Measure real devices; do not claim performance based only on a desktop preview.

## 19. Accessibility and usability
- Readable contrast and scalable UI where feasible.
- Do not rely on color alone for status.
- Support remappable or alternative input where feasible.
- Clear pause and restart controls.
- Avoid flashing effects; offer reduced-motion mode.
- Sound is supplementary, not the only source of critical information.

## 20. Data, privacy, and security
- MVP stores progress locally and collects no personal data.
- No account or server is required.
- Validate and version persisted data; treat local data as untrusted input.
- Avoid storing secrets. No secrets are needed in the client.
- Protect economy logic from accidental double-processing, while acknowledging local-only saves are not cheat-proof.
- Future online features require a privacy and threat review.

## 21. Testing and acceptance
- Unit tests for physics, deterministic generation, solvability, rewards, save migrations, and unlock transactions.
- Integration tests for scene transitions, save/load, pause/resume, and platform adapters.
- E2E tests for a complete level on Web and Android.
- Visual regression checks for key landscape viewports.
- Offline tests: Android airplane-mode cold start; Web after successful asset cache.
- Coverage gate: 95% line / 90% branch for measured production logic, with meaningful assertions and reviewed exclusions.
- Acceptance criteria are detailed in `ACCEPTANCE_CRITERIA.md`.

## 22. Release and distribution
- Web release: static build deployed to approved free hosting.
- Android release: signed APK published as a versioned downloadable artifact.
- No publish/deploy/release action without explicit user approval.
- Each release includes version, changelog, checksum, test report, known issues, and rollback/recovery notes.

## 23. Future scope (not MVP commitments)
Optional cloud save, online leaderboard, extra modes, seasonal content, accessibility enhancements, localization, and community level sharing. Each requires a separate approved change request and cost/privacy assessment.

## 24. Success measures
- First-time player can understand the core interaction without external instructions.
- Players can complete early tutorial levels without unexplained failure.
- No known progression soft-locks.
- Generated levels pass solvability validation.
- Offline acceptance tests pass on both platforms under their stated conditions.
- Performance budgets are met on named reference devices.
- Crash-free test sessions and no known critical data-loss defects before release.
