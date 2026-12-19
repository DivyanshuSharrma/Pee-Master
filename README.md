<div align="center">

<img src="public/assets/branding/logo.png" alt="PEE MASTER Logo" width="320" />

# 👑 PEE MASTER

**A deterministic, landscape-first, offline-first 2D cartoon physics arcade game for Web PWA & Android.**

[![Phaser](https://img.shields.io/badge/Phaser-3.90.0-7AC12B?style=for-the-badge&logo=phaser&logoColor=white)](https://phaser.io/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0.3-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8.4.4-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Capacitor](https://img.shields.io/badge/Capacitor-9.2.0-119EFF?style=for-the-badge&logo=capacitor&logoColor=white)](https://capacitorjs.com/)
[![Offline PWA](https://img.shields.io/badge/Offline-PWA%20%2B%20IndexedDB-F9C823?style=for-the-badge)](#offline-first--persistence)

*Dial in your **Angle**, tune your **Pressure**, bank off **Bounce Pads**, ride the **Wind**, dodge **Moving Obstacles**, and land a **Bullseye**.*

</div>

---

## 🎨 Visual Direction & Palette

Designed around a clean, playful, non-graphic bathroom slapstick aesthetic with warm tile backdrops, bold `#2A1D17` cartoon outlines, and a unified pastel-arcade palette:

| Token | Hex | Role |
| :--- | :--- | :--- |
| **Soft Pink** | `#F6E2E9` | Bathroom tile warmth & secondary cards |
| **Warm Off-White** | `#FEFAF3` | HUD panels, modals & character cards |
| **Sage Green** | `#B8CFB3` | Pedestals, wind badges & select controls |
| **Muted Green** | `#84A282` | Obstacles & active selection accents |
| **Arcade Gold** | `#F9C823` | Coins, stars, fluid stream & arrow controls |

<div align="center">
<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/design/references/home-reference.jpg" alt="Menu Visual Direction" width="100%" />
      <br /><sub><b>Menu & Lobby Direction</b> — Landscape 16:9 composition</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/design/references/gameplay-reference.jpg" alt="Gameplay Visual Direction" width="100%" />
      <br /><sub><b>Gameplay HUD Direction</b> — Thumb-zone Angle, SHOOT! & Pressure</sub>
    </td>
  </tr>
</table>
</div>

---

## 🕹️ Meet the Roster

Five original cartoon personalities — **100% cosmetic**, zero pay-to-win, each with bundled transparent RGBA sprites (`idle`, `shoot`, `happy`, `surprised`) and distinct motion profiles:

<div align="center">
  <img src="characters/character-selection-atlas.png" alt="PEE MASTER Character Roster" width="100%" />
</div>

| Character | Tagline | Personality Style | Unlock Cost |
| :--- | :--- | :--- | :---: |
| **Sunny** | *Original bathroom champ* | Energetic & expressive | **Free (Default)** |
| **Chill Lou** | *Cool under pressure* | Relaxed & confident | `40` Coins |
| **Capt. Flush** | *Defender of porcelain* | Heroic & exaggerated | `80` Coins |
| **Disco Ray** | *Groovy golden arc* | Rhythmic & funky | `120` Coins |
| **Prof. Fizz** | *Calculated trajectories* | Eccentric & scientific | `160` Coins |

> Full sprite manifest & Phaser scaling notes live in [`characters/README.md`](characters/README.md).

---

## ⚡ Core Gameplay & Engineering Highlights

### 1. Deterministic Fixed-Step Physics (`60 Hz`)
- **Single Source of Truth**: Live flight and trajectory preview dots share the exact same `physicsSim.ts` + `collision.ts` integrator (`1/60 s` fixed step with bounded catch-up steps).
- **Dynamic World Elements**: Deterministic sinusoidal moving obstacles (`dynamicObstacles.ts`), bounded restitution bounce pads, and level wind acceleration.
- **Fluid Stream Rendering**: Smooth midpoint-interpolated liquid ribbon (`StreamRenderer.ts`) with pressure-scaled width, soft highlights, moving droplets, and leading-edge breakup.

### 2. Procedural Level Pipeline with Guaranteed Solvability
Every level past Level 1 is deterministically generated from a seed and **never** reaches the player without passing real Phase 1 physics solvability validation:

```mermaid
flowchart LR
  S["Seed + Level Index"] --> D["Difficulty Model<br/>(with Relief Levels)"]
  D --> G["Level Grammar &<br/>Candidate Generator"]
  G --> V1["Geometry & Bounds<br/>Validation"]
  V1 --> V2["Physics Solvability<br/>Validator"]
  V2 -- "Fail (Bounded Retries)" --> G
  V2 -- "Pass / Fallback" --> L["Final Validated Level"]
  L --> P["GameScene + Seed Persistence"]
```

### 3. Exploit-Resistant Economy & Atomic Unlocks
- **Integer-Only Capped Rewards**: Base + Accuracy + Star + Efficient-Attempt bonuses (`rewardCalculator.ts`) with strict individual and total caps.
- **Idempotency & Atomicity**: Completion rewards are granted once per legitimate completion, and character unlocks execute through `transactionEngine.ts` inside IndexedDB (`v1 → v2` schema migration) to prevent negative balances or double-spending.

### 4. Accessibility, Game Feel & Offline-First
- **Reduced-Motion Support**: Persistent toggle alongside SFX Mute; suppresses camera shake, idle bobbing, and long transitions while keeping critical gameplay feedback visible.
- **Zero-Network Core**: Custom Web Audio API synthesized SFX (`soundEffects.ts`), bundled local sprites, and Vite PWA Service Worker precache (`dist/sw.js` — `25` entries, `1965.14 KiB`).

---

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Start local dev server (landscape 16:9)
npm run dev

# Build production Web PWA + Service Worker
npm run build

# Preview production build locally
npm run preview

# Sync Web assets to Android Capacitor project
npm run cap:sync
```

---

## 🧪 Verification & Quality Gates

All code adheres to strict TypeScript, ESLint, `< 300` LOC per source file, and automated unit + E2E gates:

| Gate | Command | Latest Verified Result |
| :--- | :--- | :--- |
| **Typecheck** | `npm run typecheck` | `0` errors (`tsc --noEmit`) |
| **Lint** | `npm run lint` | `0` errors, `0` warnings (`eslint .`) |
| **Unit & Coverage** | `npm run test:coverage` | **22/22** files, **62/62** tests • **97.43%** lines, **90.63%** branches |
| **Production Build** | `npm run build` | Passed • `25` SW precache entries (`1965.14 KiB`) |
| **End-to-End** | `npm run test:e2e` | **7/7** Playwright specs passed (`phase0`–`phase4`) |
| **Android Sync** | `npm run cap:sync` | Synced `dist/` to `android/app/src/main/assets/public` |

---

## 🗺️ Project Structure & Roadmap

```text
pee master/
├── characters/                  # Master 512x768 RGBA character assets & atlas
├── docs/                        # PRD, GDD, Architecture, Physics, Level Gen & Roadmap
├── public/assets/               # Optimized runtime branding & character sprites
├── src/
│   ├── audio/                   # Web Audio API synthesized SFX
│   ├── characters/              # Catalog, sprite manifest & animation state machine
│   ├── config/                  # Typed app, gameplay, economy & animation configs
│   ├── levels/                  # Seeded RNG, difficulty model, grammar & validator
│   ├── platform/                # IndexedDB adapter, migrations, viewport & Phaser config
│   ├── progression/             # Progress service, reward calculator & atomic transactions
│   ├── scenes/                  # Menu, Characters, GameScene, HUD, particles & stream
│   ├── simulation/              # Fixed-step physics, collisions, aim & dynamic obstacles
│   └── ui/                      # Sliders, overlays, vector icons & onboarding hints
└── tests/                       # Vitest unit tests + Playwright E2E specs
```

- **Phases 0–4**: Complete (Vertical slice, procedural solvable levels, coin economy & character unlocks, dynamic obstacles, slapstick reactions, Reduced-Motion, onboarding, and sprite/animation polish).
- **Phase 5 — Platform Hardening**: Web static hosting rehearsal, Android signed APK rehearsal, and device/emulator lifecycle testing.
- **Phase 6 — Release Candidate**: Final release audit and explicit approval before publishing.

---

<div align="center">
  <sub>Built with <b>Phaser 3.90.0</b> • <b>TypeScript</b> • <b>Vite</b> • <b>Capacitor 9</b> • Governed by <code>AGENTS.md</code></sub>
</div>
