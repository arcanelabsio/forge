---
id: ADR-0004
title: Gemini CLI is no longer a supported assistant; upgrades clean up its assets
status: Accepted
date: 2026-12-02
---

## Context

ADR-0001 established one assistant-agnostic `ForgePlugin` rendered by per-assistant adapters, and at the time Forge shipped four: Claude Code, GitHub Copilot, Codex, and Gemini CLI. Copilot, Codex, and Claude Code are the adapters worth investing in; Gemini has no meaningful user base. Its adapter still carried ongoing cost (renderers, install layout, legacy-migration paths, unit and smoke coverage), and some of that cost leaked into the shared contract: `ForgePlugin.allowEmptyArguments` and the per-domain `geminiPromptLine` existed only to serve the Gemini TOML command.

## Options Considered

### Option A: Keep the Gemini adapter
- **Pro:** nothing changes for anyone who does use it.
- **Con:** keeps paying maintenance and test cost for an assistant with no real users; Gemini-only fields stay in the shared contract.

### Option B: Remove the adapter; every install/uninstall cleans up Forge's Gemini assets
- **Pro:** upgrades leave nothing behind. Forge only looks after the three supported assistants and removes what it created elsewhere.
- **Con:** a small amount of Gemini knowledge (root directory name) remains, as one row of data.

### Option C: Remove the adapter entirely and leave existing files in place
- **Pro:** smallest code change.
- **Con:** orphaned Forge files under `~/.gemini` after upgrade, with manual cleanup that only works on 1.x.

## Decision

Option B. Forge supports Claude Code, GitHub Copilot, and Codex. Gemini becomes a row in `RETIRED_ASSISTANTS` (`src/services/assistants/retired.ts`), and `cleanupRetiredAssistants()` runs on every install and uninstall, whichever assistants are selected. It removes only Forge-owned locations: `~/.gemini/forge/`, `~/.gemini/commands/forge/`, and `forge-*` Markdown agents carrying the Forge managed marker. `--assistants gemini` is rejected as an unknown target.

## Consequences

### Positive
- `AssistantId`, the registry, renderers, and the `ForgePlugin` contract carry no Gemini-specific code or fields.
- Upgrading is self-cleaning. Retiring another assistant later is the same move: delete its adapter and add a row to `RETIRED_ASSISTANTS`.

### Negative
- Customizations a user added inside Forge's Gemini agent files are removed with them. That is acceptable for an unsupported assistant.

### Risks
- Scripts that pass `--assistants gemini` now fail, and scripts that answered the interactive menu by number are affected by the renumbering (1 Copilot, 2 Claude, 3 Codex, 4 All).
- The cleanup deletes whole `forge/` and `commands/forge/` directories under `~/.gemini`. Both are Forge's namespace, but a user who put their own files there loses them.
