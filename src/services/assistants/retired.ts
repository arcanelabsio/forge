import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { FORGE_MANAGED_START } from './copilot.js';

/**
 * An assistant Forge used to install into but no longer supports.
 *
 * Retired assistants have no adapter. Their only remaining footprint is this
 * table, which lets every install and uninstall remove what earlier Forge
 * versions wrote under the assistant's root, so upgrades leave nothing behind.
 */
export interface RetiredAssistant {
  id: string;
  name: string;
  /** Directory under the user's home that held the assistant's config, e.g. `.gemini`. */
  rootDirName: string;
}

export const RETIRED_ASSISTANTS: readonly RetiredAssistant[] = [
  { id: 'gemini', name: 'Gemini', rootDirName: '.gemini' },
];

export interface RetiredAssistantCleanupResult {
  id: string;
  name: string;
  removedPaths: string[];
}

/**
 * Removes every Forge-created asset for each retired assistant.
 *
 * Only Forge-owned locations are touched:
 * - `<root>/forge/` (workflows and any legacy bundled runtime), removed whole.
 * - `<root>/commands/forge/` (the `forge:` command namespace), removed whole.
 * - `<root>/agents/forge-*.md` and legacy `<root>/forge-*.md` / `<root>/forge:*.md`,
 *   removed only when they carry the Forge managed-block marker.
 * The assistant's root and its shared `agents/` and `commands/` directories stay,
 * so the assistant's own configuration and the user's unrelated files are kept.
 * Results list only assistants where something was removed.
 */
export async function cleanupRetiredAssistants(
  homeDir: string = os.homedir(),
  retired: readonly RetiredAssistant[] = RETIRED_ASSISTANTS,
): Promise<RetiredAssistantCleanupResult[]> {
  const results: RetiredAssistantCleanupResult[] = [];

  for (const assistant of retired) {
    const rootPath = path.join(homeDir, assistant.rootDirName);
    const removedPaths = [
      ...await removeIfExists(path.join(rootPath, 'forge')),
      ...await removeIfExists(path.join(rootPath, 'commands', 'forge')),
      ...await removeManagedForgeMarkdown(path.join(rootPath, 'agents')),
      ...await removeManagedForgeMarkdown(rootPath),
    ];

    if (removedPaths.length > 0) {
      results.push({ id: assistant.id, name: assistant.name, removedPaths });
    }
  }

  return results;
}

async function removeIfExists(targetPath: string): Promise<string[]> {
  try {
    await fs.access(targetPath);
  } catch {
    return [];
  }

  await fs.rm(targetPath, { recursive: true, force: true });
  return [targetPath];
}

async function removeManagedForgeMarkdown(directoryPath: string): Promise<string[]> {
  let entries: string[];
  try {
    entries = await fs.readdir(directoryPath);
  } catch {
    return [];
  }

  const removed: string[] = [];
  for (const entry of entries) {
    if (!/^forge[-:].+\.md$/.test(entry)) {
      continue;
    }

    const filePath = path.join(directoryPath, entry);
    let content: string;
    try {
      content = await fs.readFile(filePath, 'utf8');
    } catch {
      continue;
    }

    if (content.includes(FORGE_MANAGED_START)) {
      await fs.rm(filePath, { force: true });
      removed.push(filePath);
    }
  }

  return removed;
}
