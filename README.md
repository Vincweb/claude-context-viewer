<p align="center">
  <img src="docs/media/banner.png" alt="claude-context — see what Claude Code actually loads into a session" width="100%">
</p>

# claude-context-viewer

**See what Claude Code actually loads into a session.** Every injected layer, per project and per
session, down to the exact text — and whether the auto-memory around it still holds together.

![licence MIT](https://img.shields.io/badge/licence-MIT-1a1a19)
![node >= 20](https://img.shields.io/badge/node-%3E%3D20-1a1a19)
![zero dependencies](https://img.shields.io/badge/dependencies-0-1a1a19)
![runs on 127.0.0.1](https://img.shields.io/badge/runs%20on-127.0.0.1-1a1a19)
![writes nothing](https://img.shields.io/badge/writes-nothing-b5502e)

```bash
npx claude-context-viewer
```

[![The project list: one folder per working directory, with the worktrees made from a checkout drawn joined underneath it, and the throwaway folders behind a filter.](docs/media/projects.png)](docs/media/projects.png)

<sup>Screenshot taken against an example folder of invented projects.</sup>

## Why

`/context` in the terminal gives you a token total per layer, for the session you are sitting in.
This reads the transcripts on disk instead. So it works for any session, past or present, across
every project on the machine — and it shows the **contents** of each layer, not only its size.

Which answers questions the total cannot:

- **Why is my `CLAUDE.md` not being read?** A file that exists, holds nothing, and is never seen is
  a different problem from one that is missing. Only the two side by side tell you which you have.
- **What is my auto-memory costing me?** `MEMORY.md` is loaded whole on every single session. Its
  size is a fixed cost, and the page states it as one — in tokens, and per line.
- **Which memory is broken?** A `[[link]]` to a memory that was never written, a file with no line
  in the index, a `type:` written at the frontmatter root where it is read as no type at all.
- **What did that sub-agent read?** A sub-agent runs a context window of its own and only its final
  report comes back, so none of it lands in the session's figures. Its transcript is the only
  record, and it is sitting in the project folder.

## Install

Nothing to install:

```bash
npx claude-context-viewer
```

Or keep it around:

```bash
npm i -g claude-context-viewer
claude-context-viewer
```

It serves `http://127.0.0.1:4700` and opens it in your default browser. Run it again and it opens
the copy already running instead; if something else holds the port, it takes the next free one.
Node 20 or newer, no runtime dependencies, and nothing leaves the machine.

```
Options
  -p, --port <n>      port to serve on (default: 4700, or the next free one)
      --host <host>   host to bind (default: 127.0.0.1)
      --no-open       do not open the page in the browser
  -h, --help          show this message
  -v, --version       show the version
```

Set `CLAUDE_CONFIG_DIR` to change which Claude folder it offers first; any other folder can be
picked in the page.

## On the terminal

The same findings, without the page, for a quick look, a script or a hook:

| Command                                    | What it does                                                                                                                                                                                                                                                                                                                                            |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `claude-context-viewer doctor`             | A one-screen check-up: projects and sessions, what could be tidied, memory that does not add up, `MEMORY.md` files near their load cap, and what the skill and agent descriptions cost every session.                                                                                                                                                   |
| `claude-context-viewer cleanup`            | What the cleanup page finds, grouped by why. `--prompt` prints the prompt that tidies it, to paste into Claude Code.                                                                                                                                                                                                                                    |
| `claude-context-viewer memory [project]`   | What does not add up in a project's memory. With no project outside one, or with `--all`, a count for every project. `--prompt` prints the fix prompt.                                                                                                                                                                                                  |
| `claude-context-viewer audit [project]`    | Asks Claude to audit the memory for contradictions, stale facts, duplicates and memories that no longer serve, in a terminal session you drive. `--run` prints a report instead, from a `claude -p` run given only tools that read (files, search, git history). `--open` opens it in the Claude app.                                                   |
| `claude-context-viewer promote [project]`  | Asks Claude which memories belong in the repository instead: lasting project rules to `CLAUDE.md` or `.claude/rules/`, useful knowledge to the docs, and what stays in memory (personal preferences, one-off cases, flagged when stale). It proposes the moves and changes nothing until you approve. Same `--run`, `--open` and `--prompt` as `audit`. |
| `claude-context-viewer fix [project]`      | The memory fix prompt, run the same way. A long one (a folder with a hundred problems makes a 40 000-character prompt) goes through the terminal, where a link to the app cannot carry it.                                                                                                                                                              |
| `claude-context-viewer sessions [project]` | A project's sessions, each with the window the API measured: at its last request, at its fullest, and how many times it was compacted.                                                                                                                                                                                                                  |
| `claude-context-viewer context [session]`  | One session: the window the API measured, request after request, what it holds now, then the weight of each layer, grouped as in the page. The newest session of the current project by default.                                                                                                                                                        |
| `claude-context-viewer why <file>`         | Whether a `CLAUDE.md`, a rule or a memory file is loaded, when, and for which projects.                                                                                                                                                                                                                                                                 |

A project is a directory (the current one by default, or any folder inside it), a folder name under
`projects/`, or a project's name. `--json` gives machine-readable output, `--home` picks another
Claude folder. The terminal output and the prompts are in English; only the page offers French.
`claude-context-viewer <command> --help` lists a command's options, and `ccv` is the same program
under a shorter name. A session is named by its id or the start of it. In a terminal the output is
coloured and drawn (bars, a curve); piped, with `NO_COLOR` set, or as `--json`, it is plain.

`doctor`, `cleanup` and `memory` exit 1 when they find something and 0 when they do not, so they fit
a hook or a scheduled check. `why` reads like `grep`: 0 when at least one project loads the file, 1
when none does. A command line that cannot be run as typed (an unknown command or option) exits 2.

## What it shows

**Home.** A picker, and three short explainers with diagrams: how the system prompt is assembled
and sent as one text, how a conversation fills a finite window until the older turns are compacted,
and what a token is — including the rule this page uses to estimate them. The folder it opens on is
one of the Claude folders found on this machine (`~/.claude`, `CLAUDE_CONFIG_DIR`, any
`~/.claude-*` sibling) or one you name. The choice lives in the URL, so a link to a project
survives a reload and two tabs can hold two folders.

**Projects.** One folder per working directory Claude Code has run in — the screenshot above.
Worktrees are grouped under their checkout: a worktree gets its own transcripts but loads the
memory of the checkout it came from, and that is the only record of which, since the folder names
cannot say. A group is as recent as the most recent thing in it, so work in a worktree floats its
checkout up. The throwaway folders a headless run leaves behind sit behind a checkbox. And _last
active_ is read from the last record in the transcript rather than the file's date, which gets
touched by a session resumed without a word said. A folder whose directory or worktree no longer
exists says so, and a folder holding only memory, with no transcript to name its directory, has
that directory found on disk from its encoded name.

**Cleanup.** What in the Claude folder is probably no longer needed: folders with neither session
nor memory, worktrees deleted from disk, worktrees idle for two weeks that git says would lose
nothing (no change, no untracked file, no commit missing from a remote), the memory of a repository
that moved, and memory folders that duplicate another. Each comes with a box to leave it out, and
the result is a prompt that moves what is chosen to the trash. Projects whose memory does not add
up are listed at the top, each linking to its memory tab.

**Instructions.** Every file that _can_ put instructions into a session here, next to whether it
ever did: the machine-wide `~/.claude/CLAUDE.md`, an organisation's managed settings, the
repository's `CLAUDE.md` and `CLAUDE.local.md`, the memory index, every subdirectory `CLAUDE.md`
— loaded only when Claude touches a file under it — and any `@import` they pull in. Each row opens
onto the file, rendered as Markdown or shown as source. A link inside one of these files is a path
on disk rather than a URL, so following one reads that path and shows it, `../../` and all. Only
paths inside the project or the Claude folder are served.

**Memory.** The files in `memory/`, their frontmatter, what each one costs, and what does not add
up: a `[[link]]` to a memory that was never written, a file with no line in `MEMORY.md`, an index
line pointing at a file that is gone, and eight ways a frontmatter can stop a file working — no
`---` block, no `name:` for a link to reach, a `name:` written as a sentence, a `name:` that
disagrees with the filename, no `description:`, a `type:` at the root instead of under `metadata:`,
no type, or one outside the four the instructions ask for. Style is deliberately left alone:
measured against a real folder of 77 memories, checking for the `**Why:**` and `**How to apply:**`
lines flagged more than half of them, which buries the faults that matter. A **Fix these** button
writes the repair up as a prompt. Those checks are about shape; a **contradiction audit** prompt
asks Claude for the rest: memories that contradict each other, facts the code has since proved
wrong, duplicates. A **promote** prompt sorts the memory by where it belongs: memory is local,
capped and never reviewed, so a lasting project decision should move to `CLAUDE.md`, a
`.claude/rules/` rule or the docs, leaving personal preferences and one-off cases behind. Each memory also says which session wrote it, and from which worktree, even one
since deleted. Every prompt can be copied, or opened straight in a new Claude Code session of the
desktop app, which asks to confirm the folder and sends nothing on its own. This page never writes.

**Skills & agents.** The skills, sub-agents, commands and output styles a session in this
directory can be offered, from the user folder, the repository's `.claude/` and installed plugins,
plus any sub-agent memory. Each is weighed by its description, the part that sits in context from
the start.

**Other files.** What the tabs above skip. A session that spawned sub-agents keeps their transcripts
in a subdirectory of its own; a tool result too large to sit inline is spilled to a file beside it;
workflow runs, published artifacts, hook output and the desktop app's own markers land there too.
Sub-agents are named by the type they ran as and what they were asked to do.

**The window, measured.** Every reply is recorded with the tokens its request was sent, counted by
the API. A session opens on that: how full the window is now, how full it has been, what it cost
before the first reply, and a curve of every request with each compaction marked. Below it, what
the window holds now, from the top: the injected stack, the compaction summary, what was typed,
what Claude wrote, the tool calls and their results, with the heaviest results named. These parts
are weighed in characters, so what the measure holds beyond them (sealed thinking, images) is shown
as not weighed rather than hidden. Sub-agents and advisor calls fill windows of their own and are
left out.

**Session layers.** The system prompt block by block, the `CLAUDE.md` and nested `CLAUDE.md` files,
the memory index, the schema of every tool on offer — built-in and MCP apart — the deferred tool,
skill and sub-agent listings, the MCP instructions, the hooks that injected context, the per-turn reminders, and everything the work itself dragged in: files read and edited,
directory listings, plans, queued prompts. Grouped, sorted by weight, expandable down to the exact
text. Startup context and what accumulated while working are counted separately. A session that was
compacted opens on what is in context now — the stack injected again after the last compaction, its
summary and whatever was added since — and can be switched to everything it loaded from the start.
MCP tool schemas are grouped by server, a search runs over all the loaded text, and the stack can be
compared with the one the project's previous session was given: what was added, removed or resized.
Recent Claude Code versions also record each request's shape; when they did, the exact system
blocks and tool list of the last request are shown, with its model and effort.

## Where the data comes from

`~/.claude/projects/<slug>/<session>.jsonl`. Each session's `attachment` records are the layers,
and one of them — `prompt_snapshot` — holds the system prompt itself and, under `tools`, the
definition of every tool sent with it. The tool, skill, sub-agent and MCP listings are recorded as
deltas — names added, names removed — and are summed back into what the session was offered. A
`compact_boundary` record marks each compaction; its `compactMetadata` holds the measured token
counts and the earlier records kept in context. Beside the transcripts sit
`memory/` and, for a session that needed them, a subdirectory of its own holding
`subagents/agent-*.jsonl`, `tool-results/`, `workflows/` and any artifact it published.
The `api-request-shape` and `api-request` records, when present, are what was sent. Skills,
agents, commands and output styles come from `~/.claude/`, the repository's `.claude/` and the
plugins listed in `~/.claude/plugins/installed_plugins.json`. Cleanup asks git, read-only and
without taking its locks, whether a worktree holds anything a removal would lose.

The page follows the folder while it is open: the server watches it and names the project folders
that changed, and only the matching data is read again. Nothing is polled, so an idle folder costs
one open connection and no work.

What it does not do is swap the page out from under you. The change is offered instead: the button
beside the project filter wakes up with a bar running across it, and the table takes the change in
when the bar runs out, or the moment you click. Idle it is disabled — and it says so plainly when
the folder cannot be watched at all, rather than reading as current while the page quietly stops
keeping up. Then the list moves rather than jumping: a folder that has just been worked in travels
up to where it now belongs, the rows it displaced follow in a wave, and a folder seen for the first
time fades in. All of it is skipped under `prefers-reduced-motion`.

## What it cannot tell you

Token counts are characters over four, and every total here is a lower bound. Two gaps are worth
knowing about before reading too much into a number.

- **Each layer is recorded bare.** The tool schemas are in the transcript — the `tools` key of the
  `prompt_snapshot` record, which this counts; only its `systemPrompt` array has none. What is
  missing is the wrapping Claude Code puts around a layer before sending it — the reminder tags, the
  sentence that introduces a listing — and the prose of the few layers recorded only as settings,
  such as the advisor tool.
- **Which individual memories were recalled is recorded nowhere.** The fixed cost of `MEMORY.md` is
  measurable; the memories that actually fired are not. They show up only when Claude opened one as
  a file, which lands in the runtime group like any other read.

Nothing is written. The server binds `127.0.0.1`, refuses cross-site requests, and answers only to
`localhost`, an IP address or the name given to `--host` — so a page that rebinds its own domain to
`127.0.0.1` cannot read it either. Transcripts hold whatever was said and pasted into a session.

## Development

```bash
pnpm install
pnpm dev          # API from source on :4700, Vite on :4701
pnpm test         # unit tests, node:test through tsx
pnpm check        # lint, type-check, test, build
pnpm format       # prettier
```

CI runs those checks and then a smoke test of the built server: it points the CLI at a fixture
Claude folder and asserts the page comes up, the project and its memory are read back, a
cross-site request and a request addressed to a foreign host are both refused, and nothing in the
folder was written to.

A release is a tag. `git tag v0.2.0 && git push --tags` verifies the tag matches `package.json`,
attaches the tarball to a GitHub Release, and publishes to npm with provenance through trusted
publishing — no token is stored anywhere.

The server is plain `node:http` with no framework; the page is React and Tailwind, with TanStack
Query for the reads. `src/server` reads the transcripts, `src/client` draws them, and `src/shared`
holds the types and the routes both ends agree on.

## Licence

MIT © Vincent Caudron

A personal tool, not affiliated with or endorsed by Anthropic.
