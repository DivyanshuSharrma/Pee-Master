# Antigravity Setup

This project targets Google Antigravity. Current Antigravity customization discovery supports workspace rules, skills, custom agents, and MCP configuration under `.agents/`, plus root `AGENTS.md`.

## Included locations
- `AGENTS.md`: repository-level instructions.
- `.agents/rules/*.md`: persistent project rules.
- `.agents/agents/*.md`: specialist agent profiles.
- `.agents/skills/<name>/SKILL.md`: reusable task procedures.
- `.agents/mcp_config.json`: optional project-scoped MCP configuration placeholder.

## Skills over legacy workflows
This pack uses Skills for repeatable processes. Current Antigravity documentation indicates Workflows are being deprecated in favor of Agent Skills; avoid investing in legacy workflow files for a new project.

## Setup steps
1. Create/open the project root in Antigravity.
2. Copy/extract this pack into the repository root.
3. Confirm `AGENTS.md` and `.agents/` are visible.
4. Open Customizations and verify workspace rules, skills, and agents are discovered.
5. Ask the agent to summarize the active project contract and list the PRD's MVP scope without editing files.
6. Review the summary for omissions before asking it to scaffold anything.
7. During Phase 0, pin compatible package versions and record decisions.

## Recommended first prompt
"Read AGENTS.md, all applicable .agents/rules, docs/PRODUCT_DECISIONS.md, docs/PRD.md, docs/ARCHITECTURE.md, and docs/ANTIGRAVITY_SETUP.md. Do not edit files. Report the locked constraints, MVP scope, unresolved decisions, risks, and a Phase 0 plan. Identify any conflict or missing information. Wait for approval."

## MCP policy
Do not install MCP servers by default. Use built-in Antigravity file, terminal, and browser capabilities first. Add an MCP only when a specific capability gap is demonstrated, its source and permissions are reviewed, and it is free with no hidden quota/cost. Never add broad filesystem or shell permissions unnecessarily.
