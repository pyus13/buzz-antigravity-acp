// An agent's settings: how they are read, which of them sync, and which of
// them shape a session.
import { APPROVALS, asksForApproval, MODES } from "./constants.js";

export const DEFAULTS = Object.freeze({
  model: "",
  effort: "",
  mode: "auto",
  approvals: "buzz",
  instructions: "",
  workspace: "~/.buzz",
  scope: "thread",
});

const MODE_IDS = MODES.map(([id]) => id);
const APPROVAL_IDS = APPROVALS.map(([id]) => id);

/** An agent's saved config with every field present and valid. */
export function readConfig(value) {
  const raw = value && typeof value === "object" ? value : {};
  const text = (key) => (typeof raw[key] === "string" ? raw[key] : DEFAULTS[key]);
  return {
    model: text("model").trim(),
    effort: text("effort").trim(),
    mode: MODE_IDS.includes(raw.mode) ? raw.mode : DEFAULTS.mode,
    approvals: APPROVAL_IDS.includes(raw.approvals) ? raw.approvals : DEFAULTS.approvals,
    instructions: text("instructions"),
    workspace: text("workspace").trim() || DEFAULTS.workspace,
    scope: raw.scope === "channel" ? "channel" : "thread",
  };
}

/** The settings that sync across devices (NIP-AP `buzz.agent.settings`), as
 * Buzz's own harnesses sync them. Instructions have their own synced artifact; the
 * workspace is a path on this device. */
export const SYNCED_SCHEMA = Object.freeze({
  model: "string",
  effort: "string",
  scope: ["thread", "channel"],
  mode: MODE_IDS,
  approvals: APPROVAL_IDS,
});

/** A config with its synced fields taken from `settings`. A field they leave
 * out keeps this device's value, so agents saved before this harness synced
 * its settings keep their choices until they are next saved. */
export function withSyncedSettings(config, settings) {
  const synced = Object.fromEntries(
    Object.keys(SYNCED_SCHEMA)
      .filter((name) => typeof settings?.[name] === "string")
      .map((name) => [name, settings[name]]),
  );
  return { ...config, ...synced };
}

/** Where an Antigravity session runs. When it changes, the conversation
 * starts a new session. Instructions, memory and the rest of Buzz's system
 * prompt reach a running session with its next turn; model, thinking and
 * permissions change in place. */
export const sessionShape = (settings, cwd = settings.workspace) => JSON.stringify([cwd, settings.scope]);

/** Whether a saved session's shape still fits. One saved before 2.1, as
 * `[instructions, workspace, scope]`, fits on its workspace and scope. */
export function sameShape(saved, shape) {
  if (saved === undefined || saved === shape) return true;
  try {
    const old = JSON.parse(saved);
    const [cwd, scope] = JSON.parse(shape);
    return Array.isArray(old) && old.length === 3 && old[2] === scope && (old[1] === cwd || cwd.endsWith(old[1].replace(/^~/, "")));
  } catch {
    return false;
  }
}

/** Instructions and workspace move with an agent that changes harness, as
 * between Buzz's own harnesses. */
export function carry(saved) {
  const { instructions, workspace } = readConfig(saved);
  return {
    ...(instructions.trim() && { instructions }),
    ...(workspace !== DEFAULTS.workspace && { workspace }),
  };
}

export const adopt = (carried, config) => ({
  ...config,
  instructions: carried.instructions ?? config.instructions,
  workspace: carried.workspace ?? config.workspace,
});

/** The rows a change of harness lists, with the same ids and keys as Buzz's
 * own harnesses so an unchanged choice is not listed. */
export function describeMigration(saved) {
  const { model, effort, scope, mode, approvals } = readConfig(saved);
  return [
    { id: "model", label: "Model", isOverride: Boolean(model) },
    { id: "thinking", label: "Thinking", isOverride: Boolean(effort) },
    { id: "sessions", label: "Sessions", isOverride: scope !== DEFAULTS.scope, unchangedKey: scope },
    {
      id: "permissions",
      label: "Permissions",
      isOverride: mode !== DEFAULTS.mode || (asksForApproval(mode) && approvals !== DEFAULTS.approvals),
    },
  ];
}
