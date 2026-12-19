# Performance Budget & Measurement Plan

Targets are hypotheses until Phase 0 selects reference devices and records baselines.

| Metric | Initial target | Measurement |
|---|---:|---|
| Frame rate | 60 FPS target | Device profiling; report p50/p95 frame time |
| Input feedback | <50 ms target | Instrument input timestamp to visible state update |
| UI feedback | <100 ms target | Interaction-to-feedback measurement |
| Interactive load | <3 s target | Named cold/warm profiles; report network/device |
| Simulation step | 60 Hz candidate | Fixed-step test and profiler |
| Long frame recovery | Bounded | Stress test; no spiral of death |
| Memory | Device-specific budget | Browser/Android profiling |
| Bundle/assets | Establish baseline in Phase 0 | Build analyzer and asset inventory |

## Phase 4 Measured Web Baselines (`vite build`, Desktop Chromium)
- `dist/index.html`: `0.88 kB` (`0.51 kB` gzip)
- `dist/assets/index-CsOKQ9MC.js`: `1,265.72 kB` (`338.21 kB` gzip)
- `dist/sw.js` precache: `7 entries`, **`1480.30 KiB`** (reduced from `4237.59 KiB` by optimizing runtime `favicon.png` to `192×192` / `48.8 KB` and `logo.png` to `512×341` / `200.2 KB`, preserving high-res masters in `assets/branding/`).
- Procedural generation + dynamic solvability across 25 levels: `< 250 ms` per level in Vitest.
- Android physical-device frame/load profiling remains pending `ANDROID_HOME` / device setup.
- No unbounded loops, synchronous large storage work, or expensive per-frame allocations without evidence.
- Use object pooling only when profiling demonstrates benefit.
- Keep simulation deterministic and independent of render cadence.
- Record device model, OS, browser/WebView, build hash, test scenario, and results.
- A desktop-only benchmark cannot certify Android performance.
- Performance regression blocks release until fixed or explicitly accepted by the user.
