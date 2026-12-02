import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { access, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { cleanupRetiredAssistants, RETIRED_ASSISTANTS } from '../../../src/services/assistants/retired.js';
import { FORGE_MANAGED_START } from '../../../src/services/assistants/copilot.js';

const exists = (path: string) => access(path).then(() => true, () => false);
const managed = `---\nname: x\n---\n${FORGE_MANAGED_START}\nbody\n<!-- END FORGE MANAGED BLOCK -->\n`;

describe('retired assistant cleanup', () => {
  let home: string;

  beforeEach(async () => {
    home = await mkdtemp(join(tmpdir(), 'forge-retired-home-'));
  });

  afterEach(async () => {
    await rm(home, { recursive: true, force: true });
  });

  it('lists gemini as retired', () => {
    expect(RETIRED_ASSISTANTS.map((assistant) => assistant.id)).toEqual(['gemini']);
  });

  it('removes every Forge-created Gemini asset from a 1.x install', async () => {
    const root = join(home, '.gemini');
    await mkdir(join(root, 'commands/forge'), { recursive: true });
    await mkdir(join(root, 'agents'), { recursive: true });
    await mkdir(join(root, 'forge/workflows'), { recursive: true });
    await mkdir(join(root, 'forge/bin'), { recursive: true });
    await writeFile(join(root, 'commands/forge/discussion-analyzer.toml'), 'prompt = "x"\n');
    await writeFile(join(root, 'agents/forge-discussion-analyzer.md'), managed);
    await writeFile(join(root, 'forge/workflows/discussion-analyzer.md'), '# workflow\n');
    await writeFile(join(root, 'forge/bin/forge.mjs'), '');
    await writeFile(join(root, 'forge-issue-analyzer.md'), managed);

    const [result, ...rest] = await cleanupRetiredAssistants(home);

    expect(rest).toEqual([]);
    expect(result.id).toBe('gemini');
    expect(result.removedPaths).toHaveLength(4);
    expect(await exists(join(root, 'forge'))).toBe(false);
    expect(await exists(join(root, 'commands/forge'))).toBe(false);
    expect(await exists(join(root, 'agents/forge-discussion-analyzer.md'))).toBe(false);
    expect(await exists(join(root, 'forge-issue-analyzer.md'))).toBe(false);
  });

  it('keeps the assistant root, its shared directories, and files Forge did not create', async () => {
    const root = join(home, '.gemini');
    await mkdir(join(root, 'commands/team'), { recursive: true });
    await mkdir(join(root, 'agents'), { recursive: true });
    await writeFile(join(root, 'settings.json'), '{}');
    await writeFile(join(root, 'commands/team/deploy.toml'), 'prompt = "x"\n');
    await writeFile(join(root, 'agents/my-agent.md'), managed);
    await writeFile(join(root, 'agents/forge-notes.md'), 'my own notes, no Forge marker\n');
    await writeFile(join(root, 'agents/forge-discussion-analyzer.md'), managed);

    const results = await cleanupRetiredAssistants(home);

    expect(results[0]?.removedPaths).toEqual([join(root, 'agents/forge-discussion-analyzer.md')]);
    expect(await exists(join(root, 'settings.json'))).toBe(true);
    expect(await exists(join(root, 'commands/team/deploy.toml'))).toBe(true);
    expect(await exists(join(root, 'agents/my-agent.md'))).toBe(true);
    expect(await exists(join(root, 'agents/forge-notes.md'))).toBe(true);
  });

  it('reports nothing when no retired assets exist', async () => {
    expect(await cleanupRetiredAssistants(home)).toEqual([]);
    await mkdir(join(home, '.gemini'), { recursive: true });
    expect(await cleanupRetiredAssistants(home)).toEqual([]);
    expect(await exists(join(home, '.gemini'))).toBe(true);
  });
});
