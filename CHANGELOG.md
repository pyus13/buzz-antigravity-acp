# Changelog

## 2.2.0

- New agents use Auto. When Antigravity asks for permission in Auto or
  Accept edits, Buzz allows only Buzz tools by default. Choose **Allow
  everything** to approve other requests once. Saved Bypass and Plan modes
  keep their behavior. These choices only cover requests the CLI sends to Buzz.
- Large prompts travel in order, including emoji at chunk boundaries. A
  single CLI response over 8 MiB stops the process with an error.
- A confirmed final post ends the Buzz working indicator while the CLI
  finishes recording usage. Follow-ups start a fresh turn in the same session.
- Buzz can stop active Antigravity sessions when it retires an agent.
  Protected runs are unavailable because the CLI cannot enforce Buzz protection.
- Both the repository root and the original `plugin/` path work for installation.

## 2.1.5

- **A clear error when the sign-in falls back to the free plan.** agy keeps one
  sign-in for the whole computer, and an `agy` left open in a terminal can
  replace a Gemini Enterprise sign-in with its own each hour. An agent whose
  model the free plan lacks now says so, and how to sign in again, instead of
  asking to change its model. Agent setup reads the models again when the plan
  changes.

## 2.1.4

- **A new logo in muted colors:** a bell-curve arch with a small orb floating over
  its peak, slate blue with a softly tinted crown.

## 2.1.3

- **A logo that floats:** the planet now hovers over the chevron, with lift streaks
  under it and its shadow below.

## 2.1.2

- **The logo in the plugin's own colors:** indigo to coral, with a cyan orb, instead
  of Google's.

## 2.1.1

- **A fresh logo:** a planet lifting off an upward chevron, in the plugin list, the
  Harness picker and beside each model.

## 2.1.0

- **Sign in with Gemini Enterprise.** A work account with a company Gemini
  Enterprise license gets every model the license includes: Gemini 4 Neon,
  Carbon, Argon and Hydrogen, Gemini 3.8, 3.7 and 3.6 Flash, Gemini 3.1 Pro and
  Orchestrator, each with its own thinking levels. It is the sign-in the
  Antigravity app's "Use a Google Cloud project" uses. Settings → Agent setup
  offers it beside Sign in with Google, and switches between them.
- **Buzz's system prompt stays current.** Buzz builds it again every turn
  (memory, team, instructions, the owner's sections); a running session is
  given the new one with its next message, and keeps going. Only a new
  workspace or scope starts a new session.
- **More of what Buzz's own harnesses do:** conversation folders, each
  conversation's own prompt sections, plugins' notes, routed task subthreads,
  guarded wakes, model routes, Buzz-tool steps marked as Buzz's, the session's
  context size for Buzz's tools, Antigravity's skills in the composer, and the
  agent's model settings for `agent_read`.
- **Where Antigravity can't reach Buzz's tools** (Gemini Enterprise keeps MCP
  servers off until an admin allows them), the agent's final message is
  posted as its reply, Buzz's prompt says it has no tools, and Agent setup
  says what the admin needs to turn on.
- Gemini Enterprise has no Auto permission mode: Auto runs as Accept edits there.

## 2.0.0

**Gemini (ACP) is now Antigravity (ACP).** Google replaced Gemini CLI with
Antigravity CLI, and since June 18, 2026 Google AI Pro and Ultra plans only
work through it. Remove Gemini (ACP) in Settings → Plugins and add this one:
its id is new, so agents made with Gemini (ACP) need making again.

- **Runs Antigravity CLI** (`agy acp --process-per-session`), signed in with
  your Google account, so your Pro or Ultra plan pays for your agents. Install
  it once with `curl -fsSL https://antigravity.google/cli/install.sh | bash`;
  the plugin says so when it's missing.
- **Every model your plan includes,** Gemini, Claude and GPT-OSS, each with its
  own **thinking levels**.
- **Works like Buzz's Claude:** a message sent mid-turn is steered into the
  running turn, sessions resume and close, Compact runs Antigravity's own
  `/compact`, and Buzz's system prompt is added to Antigravity's own.
- **Settings → Agent setup** shows the plan your account is on, warns when it
  has no Pro or Ultra plan (as on a Google Workspace account), and **Switch
  account** signs in with another one.
- **Plan** declines anything that would change a file or run a command, and
  asks Antigravity to post its plan.
- Permissions are now Bypass, Auto, Accept edits and Plan, as in Buzz's Claude.

## 1.0.1

- **A tidy New agent dialog while signed out:** the Model row says *Not signed
  in* and no longer squeezes its label with Try again and a long message.
  *Set up* beside Harness signs you in. Settings offers *Set up* there too.

## 1.0.0

First release.

- **Gemini (ACP) harness:** agents run on Gemini CLI 0.70.0 in its Agent Client
  Protocol mode, signed in with your own Google account, so a Google AI Pro or
  Ultra subscription pays for them. No API key; API key and Vertex AI variables
  are kept from it.
- **Works like Buzz's own harnesses:** mentions, Attention wakes, watches and
  timers, every Buzz tool, the model picker, Stop, Start a new session,
  Compact, and sessions that load again across restarts.
- **Sign in with Google** from Settings → Agent setup, in the browser, or with
  `gemini` in a terminal. The setup dialog names the signed-in account.
- **Activity:** each conversation's transcript in Buzz's own transcript view,
  recorded as turns run: prompts, thinking, tools, file diffs and posted
  replies.
- **Usage** per Gemini session, with cached input and thinking counted.
- **Settings sync** like Buzz's own harnesses: model, sessions and
  permissions. Instructions and workspace move with an agent that changes
  harness.
- **Stays within Buzz's limits:** idle sessions close after 15 minutes and load
  again when needed, with at most 12 open at once, and no process outlives its
  agent.
- **Where Gemini CLI offers less than Claude:** a message sent mid-turn runs as
  the next turn, Compact summarizes into a new session, Buzz's system prompt
  goes with a session's first turn, and Thinking is always Automatic.
