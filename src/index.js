// Antigravity (ACP): a Buzz harness whose agents are Google's Antigravity
// CLI, run as an Agent Client Protocol server (`agy acp`) with the person's
// own Google sign-in, so a Google AI Pro or Ultra plan pays for it instead of
// an API key.
//
// This file only says what the plugin gives Buzz. How agents run is in
// runtime/, how Antigravity CLI is spoken to in acp/, the views in ui/.
import { HANDOVER_MS, PLUGIN_ID, PROTECTION_UNAVAILABLE, SKILL_FOLDERS, TITLE, TYPE_ID } from "./constants.js";
import {
  adopt,
  carry,
  DEFAULTS,
  describeMigration,
  readConfig,
  SYNCED_SCHEMA,
  withSyncedSettings,
} from "./config.js";
import { Runtime } from "./runtime/runtime.js";
import { ActivityTab } from "./ui/activity.jsx";
import { Create, CreateAction, CreateConfiguration, CreateModel, CreateThinking } from "./ui/create.jsx";
import { HarnessIcon } from "./ui/icons.jsx";
import { providerOf } from "./ui/provider.jsx";
import { bindReact } from "./ui/react.js";
import { bindServices } from "./ui/services.js";
import { SettingsTab } from "./ui/settings.jsx";

export const inject = ["react", "agents", "host"];

export function apply(ctx) {
  const { agents, host } = ctx;
  // Only the desktop app starts processes and serves MCP; elsewhere there is
  // nothing this harness could run.
  if (!host.spawn || !host.serveMcp || !host.resolveDirectory) return;
  if (!agents.harness || !agents.storage)
    throw new Error(`${TITLE} needs a newer Buzz: this one does not let plugins run agent harnesses.`);

  const typeKey = `${ctx.pluginOwner?.id ?? PLUGIN_ID}/${TYPE_ID}`;
  const runtime = new Runtime({ agents, host, typeKey });
  const navigation = ctx.reflect?.get?.("navigation");
  bindReact(ctx.react);
  bindServices({
    runtime,
    agents,
    openSetup:
      navigation && (() => void navigation.open({ version: 1, kind: "settings", section: "agents", provider: typeKey })),
  });

  ctx.effect(() => {
    runtime.sync();
    const unsubscribe = agents.subscribe(() => runtime.sync());
    return () => {
      unsubscribe();
      runtime.dispose();
    };
  });

  agents.register({
    id: TYPE_ID,
    // What Buzz's own harnesses declare, where a plugin can do it too:
    // each turn hands over only while its trigger is still wanted; routed
    // task subthreads; plugins' notes in each turn; a conversation's own
    // folder and prompt sections; Antigravity's skills in the composer.
    supportsGuardedWake: true,
    invocationRouting: true,
    notes: true,
    conversationFolders: true,
    conversationSections: true,
    skillFolders: [...SKILL_FOLDERS],
    timeoutMs: HANDOVER_MS,
    title: TITLE,
    icon: HarnessIcon,
    description:
      "Google's Antigravity agent on this computer, on your own Google AI Pro or Ultra plan. Each thread it is mentioned in is one continuing session.",
    defaults: () => ({ config: { ...DEFAULTS } }),
    summary: (agent) => {
      const model = readConfig(agent.config).model;
      return (model && runtime.catalog.snapshot().models.find((item) => item.id === model)?.label) || model || TITLE;
    },
    // What agent_read shows of the agent's model and thinking, from what is
    // known now; nothing is read for it.
    readModelSettings: (saved) => runtime.modelSettings(readConfig(saved)),

    // New agent
    Create,
    CreateAction,
    CreateConfiguration,
    CreateModel,
    createModelReportsReadiness: true,
    CreateThinking,

    // Changing harness, sharing, syncing
    adopt,
    carry,
    describeMigration,
    exportShared: (saved) => ({ runtime: "antigravity", model: readConfig(saved).model }),
    importShared: (source) => (source.runtime === "antigravity" ? { ...DEFAULTS, model: source.model ?? "" } : undefined),
    syncedSettings: { schema: SYNCED_SCHEMA, withSynced: withSyncedSettings },

    // Settings and views
    tabs: [
      { id: "settings", title: "Settings", role: "settings", splitSettings: true, reconcilesConfig: true, component: SettingsTab },
      { id: "activity", title: "Activity", role: "activity", component: ActivityTab },
    ],
    provider: providerOf(),
    sessions: { list: (key) => runtime.sessionList(key), subscribe: runtime.subscribe },
    // Antigravity reports each turn's tokens; they are kept as they come.
    usage: (agent, options) => runtime.usage.read(agent.key, options),
    models: (agent) => runtime.models(agent),

    // Running
    protectionUnavailable: PROTECTION_UNAVAILABLE,
    retire: (key) => runtime.retire(key),
    resumes: true,
    sessionControls: {
      scope: runtime.scope,
      state: (agent, place) => runtime.sessionState(agent, place),
      run: (agent, place, action, reset) => runtime.control(agent, place, action, reset),
      subscribe: runtime.subscribe,
    },
    run: (delivery) => runtime.run(delivery),
    runOnce: (turn) => runtime.runOnce(turn),
    readFile: (agent, path) => host.readFile(path, { cwd: readConfig(agent.config).workspace }),
  });
}
