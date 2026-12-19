---
description: Architecture boundaries and dependency governance.
alwaysApply: true
---
- Keep domain/gameplay logic independent from Phaser scene composition and platform APIs.
- Use platform adapters for browser, Capacitor, input, lifecycle, and persistence.
- Keep simulation deterministic and fixed-step; rendering must not determine gameplay outcomes.
- Use validated typed configuration for tunable gameplay values.
- No network dependency in the core game path.
- Add the smallest dependency that solves a demonstrated need; inspect maintenance, license, size, security, and offline behavior first.
- No paid services, APIs, assets, or subscriptions without explicit approval.
- Avoid premature abstractions and circular dependencies.
