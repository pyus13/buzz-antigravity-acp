// One Antigravity CLI process (`agy acp`, the manifest's process) and its
// JSON-RPC connection: newline-delimited messages over stdio, as the Agent
// Client Protocol defines them.
import { ADAPTER_ENV, GOOGLE_LOGIN, INSTALL_COMMAND, PROCESS, START_TIMEOUT_MS, STDERR_LIMIT, TITLE } from "../constants.js";
import { errorText, lastLines, permissionAnswer } from "./protocol.js";

/* global __VERSION__ */
const CLIENT_INFO = { name: "buzz-antigravity-acp", version: typeof __VERSION__ === "string" ? __VERSION__ : "dev" };
const MAX_FRAME_BYTES = 8 * 1024 * 1024;
const WRITE_CHARS = 64 * 1024;

export class AcpConnection {
  /** Starts Antigravity CLI in `cwd` and completes the ACP handshake. With an
   * `agent`, the process carries a Buzz credential that acts as that agent,
   * so `buzz` commands Antigravity runs reach the community as it. */
  static async start(host, { cwd, agent, signal, permissionMode, onStderr, onDeclined } = {}) {
    const connection = new AcpConnection(permissionMode, onStderr, onDeclined);
    const cancel = () => void connection.stop();
    try {
      await connection.spawn(host, cwd, agent);
      signal?.throwIfAborted();
      signal?.addEventListener("abort", cancel, { once: true });
      if (agent && typeof connection.process.actAs === "function")
        await connection.process.actAs({ pubkey: agent.pubkey, relay: agent.relay }).catch((error) => {
          // Only `buzz` commands inside Antigravity's tools lose their identity.
          console.warn("antigravity-acp: could not bind the agent's credential", error);
        });
      connection.info = await connection.request(
        "initialize",
        {
          protocolVersion: 1,
          // Antigravity reads and writes files and runs commands itself.
          clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false },
          clientInfo: CLIENT_INFO,
        },
        START_TIMEOUT_MS,
      );
      return connection;
    } catch (error) {
      // A process that never finished starting is not left running.
      await connection.stop();
      throw error;
    } finally {
      signal?.removeEventListener("abort", cancel);
    }
  }

  /** `permissionMode(sessionId)` supplies the session's mode and approval policy. */
  constructor(permissionMode = () => undefined, onStderr = undefined, onDeclined = undefined) {
    this.permissionMode = permissionMode;
    this.onStderr = onStderr;
    /** `onDeclined(sessionId)`: Buzz declined one of the session's tools. */
    this.onDeclined = onDeclined;
    this.process = undefined;
    this.info = undefined;
    /** Why the connection ended; undefined while it is open. */
    this.closed = undefined;
    /** Set when this side ended it, so its end is not reported as a failure. */
    this.stopped = false;
    this.stderr = "";
    this.nextId = 0;
    this.writes = Promise.resolve();
    this.pending = new Map();
    this.sessionListeners = new Map();
    this.closeListeners = new Set();
  }

  async spawn(host, cwd, agent) {
    let buffer = "";
    let bytes = 0;
    const encoder = new TextEncoder();
    try {
      this.process = await host.spawn(PROCESS, {
        cwd,
        env: { ...ADAPTER_ENV },
        ...(agent ? { agentCredential: true } : {}),
        onStdout: (data) => {
          for (let start = 0; start < data.length && !this.closed;) {
            const end = data.indexOf("\n", start);
            const part = end < 0 ? data.slice(start) : data.slice(start, end);
            bytes += encoder.encode(part).length;
            if (bytes > MAX_FRAME_BYTES) {
              buffer = "";
              this.fail("Antigravity output exceeds the 8 MiB limit for a single message.");
              return;
            }
            buffer += part;
            if (end < 0) return;
            const line = buffer.trim();
            buffer = "";
            bytes = 0;
            if (line) this.receive(line);
            start = end + 1;
          }
        },
        onStderr: (data) => {
          this.stderr = (this.stderr + data).slice(-STDERR_LIMIT);
          this.onStderr?.();
        },
      });
    } catch (error) {
      const reason = errorText(error);
      // No agy: Antigravity CLI isn't installed, or not where Buzz looks.
      throw new Error(
        /no such file|not found|os error 2|enoent/i.test(reason)
          ? `${TITLE} needs Google's Antigravity CLI on this computer. Install it in a terminal with ${INSTALL_COMMAND} then press Check again in Settings → Agent setup.`
          : `Could not start Antigravity CLI (${reason}).`,
      );
    }
    void this.process.exited.then(
      (code) => {
        const status = code === null || code === undefined ? "" : ` with exit code ${code}`;
        const said = this.stderr.trim() ? `:\n${lastLines(this.stderr)}` : "";
        this.close(`${TITLE} stopped${status}${said}`);
      },
      (error) => this.close(`${TITLE} stopped: ${errorText(error)}`),
    );
  }

  get capabilities() {
    return this.info?.agentCapabilities ?? {};
  }

  get sessionCapabilities() {
    return this.capabilities.sessionCapabilities ?? {};
  }

  /** Antigravity steers a prompt sent while a turn runs into that turn. */
  get canSteer() {
    return /antigravity/i.test(this.info?.agentInfo?.name ?? "");
  }

  /** Whether Buzz's system prompt can be added to Antigravity's own. */
  get appendsSystemPrompt() {
    return this.capabilities._meta?.antigravity?.systemPrompt?.append === true;
  }

  /** Whether Antigravity offers the sign-in with a personal Google account. */
  get offersGoogleLogin() {
    return (Array.isArray(this.info?.authMethods) ? this.info.authMethods : []).some((method) => method?.id === GOOGLE_LOGIN);
  }

  /** Whether Antigravity can sign out, so another account can sign in. */
  get canLogOut() {
    return Boolean(this.capabilities.auth?.logout);
  }

  /** Calls `listener` with each `session/update` for `sessionId`. */
  onSession(sessionId, listener) {
    this.sessionListeners.set(sessionId, listener);
    return () => {
      if (this.sessionListeners.get(sessionId) === listener) this.sessionListeners.delete(sessionId);
    };
  }

  /** Calls `listener` once with the reason when the connection ends. */
  onClose(listener) {
    if (this.closed) {
      listener(this.closed, this.stopped);
      return () => {};
    }
    this.closeListeners.add(listener);
    return () => this.closeListeners.delete(listener);
  }

  request(method, params, timeoutMs) {
    if (this.closed) return Promise.reject(new Error(this.closed));
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      const timer =
        timeoutMs &&
        setTimeout(() => {
          this.pending.delete(id);
          reject(new Error(`${TITLE} did not answer ${method} in time`));
        }, timeoutMs);
      const settle = (done) => (value) => {
        clearTimeout(timer);
        done(value);
      };
      this.pending.set(id, { resolve: settle(resolve), reject: settle(reject) });
      this.write({ jsonrpc: "2.0", id, method, params });
    });
  }

  notify(method, params) {
    if (!this.closed) this.write({ jsonrpc: "2.0", method, params });
  }

  write(message) {
    // Buzz limits each write to 1 MiB. Keep a whole JSON line together in
    // the queue and never split a UTF-16 pair between host calls.
    const line = JSON.stringify(message) + "\n";
    this.writes = this.writes.then(async () => {
      for (let start = 0; start < line.length && !this.closed;) {
        let end = Math.min(start + WRITE_CHARS, line.length);
        if (end < line.length && /[\uD800-\uDBFF]/.test(line[end - 1])) end--;
        await this.process.write(line.slice(start, end));
        start = end;
      }
    }).catch((error) => this.fail(`Could not write to ${TITLE}: ${errorText(error)}`));
  }

  fail(reason) {
    this.close(reason);
    void this.process?.kill().catch(() => {});
  }

  receive(line) {
    let message;
    try {
      message = JSON.parse(line);
    } catch {
      return; // Not a protocol message, such as a stray log line.
    }
    if (typeof message?.method === "string") {
      const params = message.params ?? {};
      if (message.method === "session/update" && params.update)
        this.sessionListeners.get(params.sessionId)?.(params.update);
      if (message.id !== undefined && message.id !== null)
        this.write({ jsonrpc: "2.0", id: message.id, ...this.answer(message.method, params) });
      return;
    }
    const waiter = this.pending.get(message?.id);
    if (!waiter) return;
    this.pending.delete(message.id);
    if (message.error) {
      const error = new Error(errorText(message.error));
      error.code = message.error.code;
      waiter.reject(error);
    } else waiter.resolve(message.result);
  }

  /** Answers a request Antigravity makes of Buzz. */
  answer(method, params) {
    if (method === "session/request_permission") {
      const result = permissionAnswer(params, this.permissionMode(params.sessionId));
      const chosen = Array.isArray(params.options) && params.options.find((option) => option?.optionId === result.outcome.optionId);
      if (result.outcome.outcome === "cancelled" || String(chosen?.kind ?? "").startsWith("reject"))
        this.onDeclined?.(params.sessionId);
      return { result };
    }
    // Extensions need no answer beyond receipt.
    if (method.startsWith("_")) return { result: {} };
    return { error: { code: -32601, message: `Buzz does not offer ${method}` } };
  }

  close(reason) {
    if (this.closed) return;
    this.closed = reason;
    for (const waiter of this.pending.values()) waiter.reject(new Error(reason));
    this.pending.clear();
    this.sessionListeners.clear();
    for (const listener of this.closeListeners) listener(reason, this.stopped);
    this.closeListeners.clear();
  }

  /** Ends the connection and stops the process and its children. */
  async stop() {
    if (!this.stopped) {
      this.stopped = true;
      this.close(`${TITLE} was stopped`);
      await this.process?.kill().catch(() => {});
    }
    // Buzz acknowledges a kill before the process and its children exit.
    await this.process?.exited.catch(() => {});
  }
}
