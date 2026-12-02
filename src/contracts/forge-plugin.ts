/**
 * Shared internal model for a Forge plugin.
 *
 * A ForgePlugin represents a capability that Forge exposes to an assistant,
 * such as an analyzer or a planning specialist. This model remains
 * assistant-agnostic while adapters handle native presentation (e.g., Markdown,
 * JSON, or specialized prompt formats).
 */

export interface ForgePluginCapability {
  name: string;
  description: string;
  benefits: string[];
}

export interface ForgePluginCommand {
  name: string;
  description: string;
  usage: string;
  examples?: string[];
}

/**
 * ForgePlugin: The core model for an assistant-facing Forge capability.
 */
export interface ForgePlugin {
  /** Unique identity for this plugin (e.g., 'forge-discussion-analyzer') */
  id: string;
  /** Display name for the assistant persona */
  displayName: string;
  /** High-level purpose of this assistant persona */
  purpose: string;
  /** Core instructions/prompt for the assistant */
  instructions: string;
  /** Specific capabilities exposed by this plugin */
  capabilities: ForgePluginCapability[];
  /** Commands available to the assistant */
  commands: ForgePluginCommand[];
  /** Operating principles for the assistant */
  principles: string[];
  /**
   * Optional ordered procedure (one step per item, no leading "- ").
   * Rendered as numbered steps into every surface that drives execution —
   * agent prompts, shared workflow files, and Copilot agent/skill — so a
   * multi-step plugin cannot lose its steps on any assistant.
   */
  procedure?: string[];
  /**
   * When true, invoking the plugin with no arguments is valid: the assistant
   * proceeds with the plugin's default scope (e.g., the current branch PR)
   * instead of stopping to ask for a question.
   */
  allowEmptyArguments?: boolean;
  /** Optional metadata for assistant-specific extensions */
  metadata?: Record<string, any>;
}

/**
 * Registry of plugins available in the Forge runtime.
 */
export interface ForgePluginRegistry {
  entries: ForgePlugin[];
  defaultEntryId: string;
}
