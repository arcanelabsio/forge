---
id: ADR-0004
title: Gemini CLI is no longer a supported assistant
status: Accepted
date: 2026-12-02
---

## Context

ADR-0001 established one assistant-agnostic `ForgePlugin` rendered by per-assistant adapters, and at the time Forge shipped four: Claude Code, GitHub Copilot, Codex, and Gemini CLI. Each adapter carries ongoing cost — its own renderers, install layout, legacy-migration paths, unit and smoke coverage — and some of that cost leaked into the shared contract: `ForgePlugin.allowEmptyArguments` and the per-domain `geminiPromptLine` existed only to serve the Gemini TOML command.

## Options Considered

### Option A: Keep the Gemini adapter
- **Pro:** existing Gemini users keep receiving updates.
- **Con:** continued maintenance and test surface for an assistant we no longer prioritize; Gemini-only fields stay in the shared contract.

### Option B: Remove the adapter, keep a legacy cleanup path for `~/.gemini`
- **Pro:** upgrading users have Forge-managed Gemini files removed automatically.
- **Con:** keeps Gemini-specific path knowledge in the codebase indefinitely, contradicting the point of the removal.

### Option C: Remove the adapter entirely
- **Pro:** smallest codebase; the shared contract loses its Gemini-only fields.
- **Con:** files previously installed under `~/.gemini` are left in place; users must remove them manually (or run `forge --uninstall --assistants gemini` on a release before this change).

## Decision

Option C. Forge supports Claude Code, GitHub Copilot, and Codex. `--assistants gemini` is rejected as an unknown target.

## Consequences

### Positive
- `AssistantId`, the registry, renderers, and the `ForgePlugin` contract no longer carry Gemini-specific code or fields.
- The ADR-0001 adapter model is unchanged; re-adding an assistant is still just a new adapter.

### Negative
- Previously installed `~/.gemini/commands/forge/`, `~/.gemini/agents/forge-*.md`, and `~/.gemini/forge/workflows/` files are orphaned on upgrade.

### Risks
- Scripts that pass `--assistants gemini` now fail; scripts that answered the interactive menu with `4`/`5` now select `All`/nothing, since the menu is renumbered (1 Copilot, 2 Claude, 3 Codex, 4 All).
