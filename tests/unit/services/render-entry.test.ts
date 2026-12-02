import { describe, expect, it } from 'vitest';
import { entryRenderer } from '../../../src/services/assistants/render-entry.js';
import { forgePRArchitectEntry, forgePRReviewerEntry } from '../../../src/services/assistants/summonables.js';

describe('Copilot entry renderer procedure', () => {
  it('renders the PR reviewer procedure into the Copilot agent and skill', () => {
    const agent = entryRenderer.renderToMarkdown(forgePRReviewerEntry);
    const skill = entryRenderer.renderSkillMarkdown(forgePRReviewerEntry);

    expect(agent).toContain('## Procedure');
    expect(agent).toContain('1. Phase 0 — Inventory');
    expect(agent).toContain('Needs a human');
    expect(skill).toContain('Procedure (follow in order):');
    expect(skill).toContain('1. Phase 0 — Inventory');
    expect(skill).toContain('ledger.md');
  });

  it('omits the procedure section for plugins without one', () => {
    expect(entryRenderer.renderToMarkdown(forgePRArchitectEntry)).not.toContain('## Procedure');
    expect(entryRenderer.renderSkillMarkdown(forgePRArchitectEntry)).not.toContain('Procedure (follow in order):');
  });
});
