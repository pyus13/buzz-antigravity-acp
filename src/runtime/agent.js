// One agent on this device: its Antigravity CLI process, its conversations
// and their saved sessions, and its standalone (watch and timer) turns.
import { AcpConnection } from "../acp/connection.js";
import { errorText, observationsOf, optionOf, stepOf, tierOf } from "../acp/protocol.js";
import { CLOSE_TIMEOUT_MS, START_TIMEOUT_MS, TITLE } from "../constants.js";
import { readConfig } from "../config.js";
import { applyOptions, Conversation, outcomeOf, sessionParams, turnText, wantedOptions } from "./conversation.js";

const REMOVED = "This agent was removed";

export class AgentRuntime {
  constructor(runtime, key) {
    this.runtime = runtime;
    this.key = key;
    this.kit = runtime.kit;
    this.host = runtime.host;
    this.defaults = runtime.defaults;
    this.transcripts = runtime.transcripts;
    this.conversations = new Map();
    this.records = undefined;
    this.loaded = runtime.records.load(key).then((records) => {
      this.records = records;
      runtime.notify();
    });
    this.connection = undefined;
    this.connecting = undefined;
    /** Watch and timer turns running now, each in a session of its own. */
    this.standalone = new Map();
    /** Watch and timer turns still opening their session. */
    this.starting = 0;
    this.lifetime = new AbortController();
  }

  get disposed() {
    return this.lifetime.signal.aborted;
  }

  /** The conversation for `key`, with the session it saved, if any. */
  async conversation(key) {
    await this.loaded;
    let conversation = this.conversations.get(key);
    if (!conversation) {
      conversation = new Conversation(this, key, this.records[key]);
      this.conversations.set(key, conversation);
    }
    return conversation;
  }

  /** The conversation already in memory for a place, for session controls. */
  conversationAt(place, scope) {
    const own = scope === "thread" && place.root ? `${place.channelId}/${place.root}` : place.channelId;
    const found = this.conversations.get(own);
    if (found || own === place.channelId) return found;
    // A DM or Solo chat is one conversation, whatever thread it is shown in.
    const whole = this.conversations.get(place.channelId);
    return whole?.whole ? whole : undefined;
  }

  /** The key a place's saved session is under, for controls on a
   * conversation not yet in memory. */
  savedKeyAt(place, scope) {
    const own = scope === "thread" && place.root ? `${place.channelId}/${place.root}` : place.channelId;
    if (this.records?.[own] || own === place.channelId) return own;
    return this.records?.[place.channelId]?.whole ? place.channelId : own;
  }

  // --- the Antigravity CLI process

  /** The agent's Antigravity CLI process, started on first use. */
  async connect(agentHandle, settings) {
    if (this.disposed) throw new Error(REMOVED);
    if (this.connection && !this.connection.closed) return this.connection;
    this.connecting ??= (async () => {
      const cwd = await this.workspace(settings);
      if (this.disposed) throw new Error(REMOVED);
      const connection = await AcpConnection.start(this.host, {
        cwd,
        agent: agentHandle,
        signal: this.lifetime.signal,
        permissionMode: (sessionId) => this.modeOf(sessionId),
        onDeclined: (sessionId) => {
          for (const conversation of this.conversations.values())
            if (conversation.record?.sessionId === sessionId && conversation.turn) conversation.turn.declined = true;
        },
      });
      if (this.disposed) {
        await connection.stop();
        throw new Error(REMOVED);
      }
      connection.onClose((reason, stopped) => {
        if (this.connection === connection) this.connection = undefined;
        for (const conversation of this.conversations.values())
          if (conversation.connection === connection) conversation.lose();
        if (!stopped) console.warn(`antigravity-acp: ${reason}`);
        this.changed();
      });
      this.connection = connection;
      return connection;
    })().finally(() => {
      this.connecting = undefined;
    });
    return this.connecting;
  }

  workspace(settings) {
    return this.host.resolveDirectory(settings.workspace);
  }

  /** The conversation's Buzz tools, answered over MCP, for this turn. */
  tools(agentHandle, conversation, cwd, contextTokens) {
    const read = this.host.readFile && ((path) => this.host.readFile(path, { cwd }));
    return this.kit.tools(agentHandle, conversation, {
      ...(read ? { read } : {}),
      // The context the session used, which each message it posts carries.
      ...(contextTokens ? { contextTokens } : {}),
    });
  }

  /** The folder Buzz gave a conversation to work in, if it gave one. */
  folderOf(conversation) {
    const place = { channelId: conversation.channel, ...(conversation.root ? { root: conversation.root } : {}) };
    try {
      return this.runtime.agentsService.conversationFolder?.(this.key, place) || undefined;
    } catch {
      return undefined;
    }
  }

  /** The permission policy of the session `sessionId` runs in, if known. */
  modeOf(sessionId) {
    if (this.standalone.has(sessionId)) return this.standalone.get(sessionId);
    for (const conversation of this.conversations.values())
      if (conversation.record?.sessionId === sessionId)
        return conversation.mode ? { mode: conversation.mode, approvals: conversation.approvals } : undefined;
    return undefined;
  }

  /** Stops the process once nothing has a session open in it. */
  idle() {
    const open = [...this.conversations.values()].some((conversation) => conversation.live || conversation.busy);
    if (!open && !this.standalone.size && !this.starting && !this.connecting) void this.connection?.stop();
  }

  // --- saved sessions

  save(conversation) {
    if (!this.records || this.disposed) return;
    if (conversation.record) this.records[conversation.key] = conversation.record;
    else delete this.records[conversation.key];
    void this.runtime.records.save(this.key, this.records);
  }

  forget(key) {
    if (!this.records) return;
    delete this.records[key];
    void this.runtime.records.save(this.key, this.records);
  }

  /** The agent's sessions for views across agents, newest first. */
  sessions() {
    if (!this.records) return [];
    const keys = new Set([...Object.keys(this.records), ...this.conversations.keys()]);
    return [...keys]
      .map((key) => {
        const conversation = this.conversations.get(key);
        const record = conversation ? conversation.record : this.records[key];
        if (!record) return undefined;
        const [channelId, root] = key.split("/");
        return {
          channelId,
          ...(root ? { root } : {}),
          at: Math.max(record.at ?? 0, conversation?.used ?? 0),
          ...(conversation?.live || conversation?.busy ? { status: conversation.busy ? "Working" : "Idle" } : {}),
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.at - a.at);
  }

  /** The agent's conversations for its Activity tab, newest first. */
  rows() {
    if (!this.records) return [];
    const keys = new Set([...Object.keys(this.records), ...this.conversations.keys()]);
    return [...keys]
      .map((key) => {
        const conversation = this.conversations.get(key);
        const record = conversation ? conversation.record : this.records[key];
        if (!record) return undefined;
        const [channelId, root] = key.split("/");
        return {
          key,
          channelId,
          ...(root ? { root } : {}),
          ...(record.whole ? { whole: true } : {}),
          ...(record.where ? { where: record.where } : {}),
          at: Math.max(record.at ?? 0, conversation?.used ?? 0),
          ...(conversation?.live || conversation?.busy ? { status: conversation.busy ? "Working" : "Idle" } : {}),
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.at - a.at);
  }

  // --- shared with conversations

  opened(conversation) {
    this.runtime.opened(conversation);
  }

  closed(conversation) {
    this.runtime.closed(conversation);
  }

  makeRoom(conversation) {
    return this.runtime.makeRoom(conversation);
  }

  changed() {
    this.runtime.notify();
  }

  recordUsage(details) {
    return this.runtime.usage.add(this.key, details).catch(() => {});
  }

  modelLabel(id) {
    return this.runtime.catalog.snapshot().models.find((model) => model.id === id)?.label ?? id;
  }

  /** Tells the owner a turn failed, where the message was. */
  async report(item, error) {
    if (this.disposed) return;
    await this.kit
      .reply(item.delivery.agent, item.conversation, `${TITLE} could not finish: ${error}`, { notifyOwner: true })
      .catch((reason) => console.warn("antigravity-acp: could not report a failed turn", reason));
  }

  // --- standalone turns

  /** A watch's or timer's turn, in a one-off session that joins no
   * conversation and is closed after. */
  async runOnce({ delivery, signal, prompt, key }) {
    const settings = readConfig(delivery.config);
    const agentHandle = delivery.agent;
    let connection;
    let mcp;
    let sessionId;
    let unsubscribe;
    // Holds the process until this turn's session is open and counted.
    this.starting += 1;
    try {
      connection = await this.connect(agentHandle, settings);
      const cwd = await this.workspace(settings);
      if (signal.aborted) return { ok: false, error: "The turn was stopped before it started" };
      mcp = await this.host.serveMcp(this.tools(agentHandle, undefined, cwd));
      const system = await this.kit.systemPrompt(delivery, { scope: settings.scope, cwd, instructions: settings.instructions });
      const created = await connection.request("session/new", sessionParams(cwd, mcp, system), START_TIMEOUT_MS);
      sessionId = created.sessionId;
      this.standalone.set(sessionId, { mode: settings.mode, approvals: settings.approvals });
      this.starting -= 1;
      let last = "";
      unsubscribe = connection.onSession(sessionId, (update) => {
        const step = stepOf(update);
        const label = step && `${step.tool}\u0000${step.target ?? ""}`;
        if (!step || label === last) return;
        last = label;
        delivery.step?.(step.tool, step.target, step.buzz ? "buzz" : undefined);
      });
      const started = {
        model: optionOf(created.configOptions, "model")?.currentValue,
        effort: optionOf(created.configOptions, "thought_level")?.currentValue,
      };
      // On a model route, the route picks this turn's model and thinking.
      const pick = delivery.route ? await delivery.route() : undefined;
      if (delivery.route && !pick) return { ok: true };
      const options = await applyOptions(
        connection,
        sessionId,
        created.configOptions,
        wantedOptions(delivery, settings, this.defaults, started, pick),
        tierOf(created),
      );
      const text = await prompt();
      if (text === undefined) return { ok: true };
      if (signal.aborted) return { ok: false, error: "The turn was stopped before it started" };
      // The last check before the hand-over: a wake no longer wanted is dropped.
      if (delivery.current && !delivery.current()) return { ok: true };
      delivery.accepted?.();
      const cancel = () => connection.notify("session/cancel", { sessionId });
      signal.addEventListener("abort", cancel, { once: true });
      try {
        const answer = await connection.request("session/prompt", {
          sessionId,
          prompt: [{ type: "text", text: turnText(this.kit.standalonePrompt(agentHandle, text), settings.mode) }],
        });
        const model = optionOf(options, "model")?.currentValue;
        void this.recordUsage({ sessionId, wake: key, observations: observationsOf(answer, model) });
        const outcome = outcomeOf(answer?.stopReason);
        return outcome.stopped ? { ok: false, error: "The turn was stopped" } : { ok: outcome.ok, ...(outcome.error && { error: outcome.error }) };
      } finally {
        signal.removeEventListener("abort", cancel);
      }
    } catch (error) {
      return { ok: false, error: errorText(error) };
    } finally {
      if (!this.standalone.delete(sessionId)) this.starting -= 1;
      unsubscribe?.();
      if (sessionId && connection && !connection.closed && connection.sessionCapabilities.close)
        await connection.request("session/close", { sessionId }, CLOSE_TIMEOUT_MS).catch(() => {});
      await mcp?.close().catch(() => {});
      this.idle();
    }
  }

  /** The agent was removed here, or the plugin is unloading. */
  async dispose() {
    this.lifetime.abort();
    const connection = this.connection;
    const closing = [...this.conversations.values()].map((conversation) => conversation.dispose());
    this.connection = undefined;
    await Promise.all([...closing, connection?.stop(), this.connecting?.catch(() => {})]);
  }
}
