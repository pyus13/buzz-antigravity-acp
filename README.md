<p align="center">
  <img src="plugin/icon.png" width="96" alt="">
</p>

<h1 align="center">Antigravity (ACP) for Buzz</h1>

<p align="center">
  Run your <a href="https://github.com/block/buzz-app">Buzz</a> agents on Google's <a href="https://antigravity.google">Antigravity CLI</a>, paid for by your company's <b>Gemini Enterprise</b> license or your own <b>Google AI Pro or Ultra</b> plan. No API key.
</p>

---

Google replaced Gemini CLI with Antigravity CLI (`agy`), and since June 18, 2026 Pro and Ultra plans
only work through Antigravity. This plugin runs `agy` as an
[Agent Client Protocol](https://agentclientprotocol.com) server (`agy acp`), signed in with your Gemini
Enterprise license or Google account, so your agents get every model it includes, such as Gemini 4
Neon, Carbon and Argon, and run like Buzz's own Claude and Codex agents.

| Sign-in | Who it's for | Models |
|---|---|---|
| **Gemini Enterprise** | A work account your company gave a Gemini Enterprise license (what the Antigravity app calls *Use a Google Cloud project*) | Everything the license includes, such as Gemini 4 Neon, Carbon, Argon, Hydrogen, 3.x Flash and 3.1 Pro |
| **Google** | A personal account with Google AI Pro or Ultra | Your plan's models |
| **Google, no plan** | Any other account, Google Workspace ones included | Antigravity's free quota: Gemini 4 Hydrogen |

## Quick start

1. **On your computer:** install Antigravity CLI.

   ```sh
   curl -fsSL https://antigravity.google/cli/install.sh | bash
   ```

2. **In Buzz:** Settings → Plugins → Manage plugins → **Add** → *Git or GitHub repository*

   | Field | Value |
   |---|---|
   | Repository | `pyus13/buzz-antigravity-acp` |
   | Folder | Leave blank on `main`, or use `plugin` for existing installs and older releases |

3. **Sign in:** Settings → Agent setup → **Antigravity (ACP)** → **Sign in with Gemini Enterprise**
   (work license) or **Sign in with Google** (Pro or Ultra), and finish in your browser. Or run `agy`
   in a terminal and sign in there; both share the sign-in.

4. **Create an agent** with Harness **Antigravity (ACP)** and mention it.

## What you get

- Mentions, wakes, watches and timers, with every Buzz tool
- Model and thinking pickers with the models your license or plan includes, steering, Stop, new session and compact
- Sessions that resume after a restart, and keep going when memory or instructions change
- Buzz's memory, team, per-conversation instructions and sections, plugins' notes, conversation folders and task subthreads, as Buzz's own harnesses have them
- An Activity tab with each conversation's transcript, in Buzz's own transcript view
- Usage per session, in Buzz's usage views
- Settings → Agent setup shows your plan, and **Switch account** moves to another Google account

## Settings

| Setting | What it does |
|---|---|
| **Model**, **Thinking** | The models your plan includes, and each one's thinking levels. *Default* follows Settings → Agent setup. |
| **Instructions** | What the agent does. Added to Antigravity's own system prompt. |
| **Workspace** | The folder Antigravity works in. Default `~/.buzz`. |
| **Sessions** | One Antigravity session per thread, or per channel. |
| **Permissions** | *Auto* (default) and *Accept edits* let Antigravity decide what needs approval, answered by **Permission requests** (*Allow Buzz tools only* by default, or *Allow everything*). *Bypass* runs every tool without asking. *Plan* only posts a plan and changes nothing. |

## Troubleshooting

| You see | Do this |
|---|---|
| *needs Google's Antigravity CLI* | Run the install command above, then **Check again** in Settings → Agent setup. |
| *Sign in to Antigravity* | Press **Sign in with Google** in Settings → Agent setup, or run `agy` and sign in. |
| *no plan Antigravity counts*, only Hydrogen | A Google Workspace plan doesn't count. Press **Sign in with Gemini Enterprise** if your company gives you a license, or sign in with a personal Pro or Ultra account. |
| *can't reach Buzz's tools* | Gemini Enterprise keeps MCP servers off until an admin turns them on: Google Cloud console → Gemini Enterprise → Settings → AI developer tools → MCP servers, allowing a remote server with id `buzz`. Until then, agents reply with their final message but can't use Buzz's other tools, and timers and watches can't post. |
| *signed in on its free plan* | agy keeps one sign-in for the whole computer. An `agy` open in a terminal and signed in with Google refreshes that sign-in every hour and replaces Gemini Enterprise. Quit it (or `/logout` there and sign in with Gemini Enterprise), then press **Sign in with Gemini Enterprise** in Agent setup. |
| *could not finish: …* | The text after the colon is Antigravity's own error, such as a used-up quota. |

<details>
<summary><b>Other ways to install</b></summary>

- **From a release:** *Add from URL* with the release's `antigravity-acp-<version>.plugin.json` and its SHA-256 from `SHA256SUMS`.
- **From a folder:** clone this repository, then *Browse* to its `plugin` folder.
- **A fixed version:** put a release tag, like `v2.0.0`, in *Branch or tag*.

To update, open the plugin in Settings → Plugins and choose **Update**.

</details>

<details>
<summary><b>Develop</b></summary>

```sh
npm install
npm test           # unit, runtime and UI tests
npm run build      # build both install paths
npm run check      # verify the committed files match the build
npm run test:e2e   # real Antigravity CLI and your sign-in, a few turns
npm run icons      # redraw the icons
npm run release    # dist/ for a GitHub release
```

Buzz can install from the repository root or from `plugin/`. Edit the code in `src/`
and the manifest in `plugin/manifest.json`. Commit the output of `npm run build`
so both paths serve the same code, manifest and icon.

| Path | Owns |
|---|---|
| `src/index.js` | What the plugin registers with Buzz |
| `src/config.js` | Agent settings, sync and harness changes |
| `src/acp/` | The `agy acp` process and protocol |
| `src/runtime/` | Agents, conversations, sessions, models, defaults, transcripts, usage |
| `src/ui/` | Views built from Buzz's own components |
| `tools/icon/` | Icon sources |

`E2E_TRACE=/tmp/acp.log npm run test:e2e` records every ACP message, to see what a new `agy`
release changed.

**Releasing:** bump `version` in `package.json`, add a `CHANGELOG.md` entry, then push a
`vX.Y.Z` tag. The Release workflow publishes it.

</details>

## Notes

- Antigravity CLI keeps its sign-in in your system keychain, shared with `agy` in a terminal.
- In Plan, Buzz declines anything that would change a file or run a command, and asks Antigravity to post its plan.
- Antigravity CLI updates itself. If a new version changes its ACP server, `npm run test:e2e` shows what.
- macOS and Linux.

<sub>MIT License. Antigravity and Gemini are trademarks of Google. Not affiliated with Google or Block.</sub>
