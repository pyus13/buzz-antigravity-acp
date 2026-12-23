# Antigravity (ACP)

Run agents on Google's Antigravity CLI, paid for by your company's Gemini
Enterprise license or your own Google AI Pro or Ultra plan. No API key.

## Before you start

On each computer, install Antigravity CLI:

```sh
curl -fsSL https://antigravity.google/cli/install.sh | bash
```

Then sign in once: Settings → Agent setup → **Antigravity (ACP)** → **Sign in
with Gemini Enterprise** for a work license, or **Sign in with Google** for a
Pro or Ultra plan. Or run `agy` in a terminal and sign in there.

## Settings

- **Model, Thinking:** the models your plan includes, and each one's thinking levels.
- **Instructions:** what the agent does.
- **Workspace:** the folder Antigravity works in.
- **Sessions:** one Antigravity session per thread, or per channel.
- **Permissions:** *Auto* (default) and *Accept edits* use **Permission requests** (*Allow Buzz tools only* by default, or *Allow everything*). *Bypass* runs every tool without asking. *Plan* only posts a plan.

A Google Workspace plan doesn't count in Antigravity: with one, only Gemini 4
Hydrogen shows. Sign in with Gemini Enterprise instead if your company has it.
On Gemini Enterprise, an admin must turn on MCP servers (allowing id `buzz`)
for agents to use Buzz's tools; until then they reply with their final message.

More: [github.com/pyus13/buzz-antigravity-acp](https://github.com/pyus13/buzz-antigravity-acp)
