# Reference

What each page shows, in full, and where the data comes from. The [README](../README.md) has the
short version.

## What each page shows

**Welcome.** A picker, and three short lessons with diagrams: how the starting stack is assembled
and sent as one text, how a conversation fills a finite window until the older turns are compacted,
and what a token is, with which figures here are measured and which are weighed. The folder it
opens on is one of the Claude folders found on this machine (`~/.claude`, `CLAUDE_CONFIG_DIR`, any
`~/.claude-*` sibling) or one you name. The choice lives in the URL, so a link to a project
survives a reload and two tabs can hold two folders.

**Projects.** The page opens on what needs a look, the same findings `doctor` prints: the folders
to tidy, the projects whose memory does not add up, and the `MEMORY.md` files cut by their cap or
four fifths of the way there. Each line leads to where it is dealt with. Below it, one row per
working directory Claude Code has run in. Worktrees are folded under their checkout, with what they
hold said on the fold: a worktree gets its own transcripts but loads the memory of the checkout it
came from, and that is the only record of which, since the folder names cannot say. A group is as
recent as the most recent thing in it, so work in a worktree floats its checkout up. Chips narrow
the table to the projects with memory or to those worth a look, and a filter matches a name or a
path. _At the start_ is what the newest session held at its first request, measured by the API:
the whole starting stack and the first prompt. _Last active_ is read from the last record in the
transcript rather than the file's date, which gets touched by a session resumed without a word
said. The throwaway folders a headless run leaves behind sit behind a checkbox. A folder whose
directory or worktree no longer exists says so, and a folder holding only memory, with no
transcript to name its directory, has that directory found on disk from its encoded name. From any
page, Cmd+K or Ctrl+K goes to a project by name.

**Cleanup.** What in the Claude folder is probably no longer needed: folders with neither session
nor memory, worktrees deleted from disk, worktrees idle for two weeks that git says would lose
nothing (no change, no untracked file, no commit missing from a remote), the memory of a repository
that moved, and memory folders that duplicate another. Each comes with a box to leave it out, and
the result is a prompt that moves what is chosen to the trash. Projects whose memory does not add
up are listed at the top, each linking to its memory tab.

**Project.** Five tabs. The open one is part of the address, so a reload, a bookmark and a link
open the same one, and the browser tab is named after the project.

**Instructions.** Every file that _can_ put instructions into a session here, next to whether it
ever did: the machine-wide `~/.claude/CLAUDE.md`, an organisation's managed settings, the
repository's `CLAUDE.md` and `CLAUDE.local.md`, the memory index, every subdirectory `CLAUDE.md`
(loaded only when Claude touches a file under it) and any `@import` they pull in. Each row opens
onto the file, rendered as Markdown or shown as source. A link inside one of these files is a path
on disk rather than a URL, so following one reads that path and shows it, `../../` and all. Only
paths inside the project or the Claude folder are served.

**Memory.** The list comes first: `MEMORY.md`, then every file in `memory/` with its type, its
description and what it costs. Chips filter by type, or keep only the rows with something to fix.
What does not add up is said on the row of the file it is about: a `[[link]]` to a memory that was
never written, a file with no line in `MEMORY.md`, an index line pointing at a file that is gone,
and eight ways a frontmatter can stop a file working: no `---` block, no `name:` for a link to
reach, a `name:` written as a sentence, a `name:` that disagrees with the filename, no
`description:`, a `type:` at the root instead of under `metadata:`, no type, or one outside the
four the instructions ask for. Style is deliberately left alone: measured against a real folder of
77 memories, checking for the `**Why:**` and `**How to apply:**` lines flagged more than half of
them, which buries the faults that matter. Above the list, the index is measured against the cap
that cuts it, 200 lines or 25 KB, whichever runs out first. Three buttons write prompts. **Fix
these** writes the repair. Those checks are about shape; **Audit** asks Claude for the rest:
memories that contradict each other, facts the code has since proved wrong, duplicates. **Promote**
sorts the memory by where it belongs: memory is local, capped and never reviewed, so a lasting
project decision should move to `CLAUDE.md`, a `.claude/rules/` rule or the docs, leaving personal
preferences and one-off cases behind. Each memory also says which session wrote it, and from which
worktree, even one since deleted. Every prompt can be copied, or opened straight in a new Claude
Code session of the desktop app, which asks to confirm the folder and sends nothing on its own.

**Skills & agents.** The skills, sub-agents, commands and output styles a session in this
directory can be offered, from the user folder, the repository's `.claude/` and installed plugins,
plus any sub-agent memory. Each is weighed by its description, the part that sits in context from
the start.

**Sessions.** The project's sessions, each with the window the API measured: at its last request,
at its fullest, and how many times it was compacted.

**Other files.** What the tabs above skip. A session that spawned sub-agents keeps their
transcripts in a subdirectory of its own; a tool result too large to sit inline is spilled to a
file beside it; workflow runs, published artifacts, hook output and the desktop app's own markers
land there too. Sub-agents are named by the type they ran as and what they were asked to do.

**The window, measured.** Every reply is recorded with the tokens its request was sent, counted by
the API. A session opens on that: how full the window is now, how full it has been, what it held at
the first request, and a curve of every request with each compaction marked. Below it, what the
window holds now, from the top: the injected stack, the compaction summary, what was typed, what
Claude wrote, the tool calls and their results, with the heaviest results named. These parts are
weighed in characters, so what the measure holds beyond them (sealed thinking, images) is shown as
not weighed rather than hidden. Sub-agents and advisor calls fill windows of their own and are left
out.

**Session layers.** The system prompt block by block, the `CLAUDE.md` and nested `CLAUDE.md` files,
the memory index, the schema of every tool on offer (built-in and MCP apart), the deferred tool,
skill and sub-agent listings, the MCP instructions, the hooks that injected context, the per-turn
reminders, and everything the work itself dragged in: files read and edited, directory listings,
plans, queued prompts. Grouped, sorted by weight, expandable down to the exact text. Startup
context and what accumulated while working are counted separately. A session that was compacted
opens on what is in context now (the stack injected again after the last compaction, its summary
and whatever was added since) and can be switched to everything it loaded from the start. MCP tool
schemas are grouped by server, a search runs over all the loaded text, and the stack can be
compared with the one the project's previous session was given: what was added, removed or resized.
Recent Claude Code versions also record each request's shape; when they did, the exact system
blocks and tool list of the last request are shown, with its model and effort.

## On the terminal

Every command reads the folder the page reads and prints what the matching page shows. It runs as
`claude-context-viewer <command>` or under the shorter `ccv`. `ccv <command> --help` and
`ccv help <command>` print one command's options.

| Command              | What it prints                                                                                                                                                                                                                                                                                             |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `doctor`             | A one-screen check-up: projects and sessions, what could be tidied, memory that does not add up, `MEMORY.md` files cut by their cap or close to it, and what the skill and agent descriptions cost every session. `--project` picks whose skills and agents are weighed.                                   |
| `cleanup`            | What the cleanup page finds, grouped by why. `--prompt` prints the prompt that tidies it, to paste into Claude Code.                                                                                                                                                                                       |
| `memory [project]`   | What does not add up in a project's memory. Outside a project, or with `--all`, a count for every project. `--prompt` prints the fix prompt.                                                                                                                                                               |
| `fix [project]`      | Runs the memory fix prompt in a Claude Code session you drive. `--prompt` prints it instead. `--open` opens it in the Claude app, which a link can do for a prompt of up to 14,000 characters; a longer one goes through the terminal.                                                                     |
| `audit [project]`    | Asks Claude to audit the memory for contradictions, stale facts, duplicates and memories that no longer serve, in a terminal session you drive. `--run` prints a report instead, from a `claude -p` run given only tools that read (files, search, git history). `--open` and `--prompt` as for `fix`.     |
| `promote [project]`  | Asks Claude which memories belong in the repository instead: lasting project rules to `CLAUDE.md` or `.claude/rules/`, useful knowledge to the docs, and what stays in memory (personal preferences, one-off cases). It proposes the moves and changes nothing until you approve. Same options as `audit`. |
| `sessions [project]` | A project's sessions, newest first, each with the window the API measured: at its last request, at its fullest, and how many times it was compacted. The start of an id from this list is enough for `context`.                                                                                            |
| `context [session]`  | One session: the window the API measured, request after request, what it holds now, then the weight of each layer, grouped as in the page. Without a session, the newest of the current project, or of the one `--project` names.                                                                          |
| `why <file>`         | Whether a `CLAUDE.md`, a rule or a memory file is loaded, when, and for which projects. `--project` names the project to look at first.                                                                                                                                                                    |

A project is a directory (the current one by default, or any folder inside it), a folder name under
`projects/`, or a project's name. A session is its id or the start of it. `--home` reads another
Claude folder than the default, and `--json` gives machine-readable output on every command that
reports: `doctor`, `cleanup`, `memory`, `sessions`, `context` and `why`. A mistyped command or
option is refused, with the nearest one suggested.

In a terminal the output is coloured and drawn, with bars and a curve. Piped, with `NO_COLOR` set
or as `--json`, it is plain; `FORCE_COLOR` turns the colours back on. The terminal output and the
prompts are in English; only the page offers French.

`doctor`, `cleanup` and `memory` exit 1 when they find something and 0 when they do not, so they
fit a hook or a scheduled check. `why` reads like `grep`: 0 when at least one project loads the
file, 1 when none does. A command line that cannot be run as typed (an unknown command or option,
a project or a session that cannot be found) exits 2.

## Where the data comes from

`~/.claude/projects/<slug>/<session>.jsonl`. Each session's `attachment` records are the layers,
and one of them, `prompt_snapshot`, holds the system prompt itself and, under `tools`, the
definition of every tool sent with it. The tool, skill, sub-agent and MCP listings are recorded as
deltas (names added, names removed) and are summed back into what the session was offered. Each
`assistant` record carries the `usage` of its request: fresh input, plus what was written to and
read from the cache, is the window at that moment. A `compact_boundary` record marks each
compaction; its `compactMetadata` holds the measured token counts and the earlier records kept in
context. Beside the transcripts sit `memory/` and, for a session that needed them, a subdirectory
of its own holding `subagents/agent-*.jsonl`, `tool-results/`, `workflows/` and any artifact it
published. The `api-request-shape` and `api-request` records, when present, are what was sent.
Skills, agents, commands and output styles come from `~/.claude/`, the repository's `.claude/` and
the plugins listed in `~/.claude/plugins/installed_plugins.json`. Cleanup asks git, read-only and
without taking its locks, whether a worktree holds anything a removal would lose.

## Following the folder

The page follows the folder while it is open: the server watches it and names the project folders
that changed, and only the matching data is read again. Nothing is polled, so an idle folder costs
one open connection and no work.

What it does not do is swap the page out from under you. The change is offered instead: the button
beside the project filter wakes up with a bar running across it, and the table takes the change in
when the bar runs out, or the moment you click. Idle it is disabled, and it says so plainly when
the folder cannot be watched at all, rather than reading as current while the page quietly stops
keeping up. Then the list moves rather than jumping: a folder that has just been worked in travels
up to where it now belongs, the rows it displaced follow in a wave, and a folder seen for the first
time fades in. All of it is skipped under `prefers-reduced-motion`.

The summary above the project list follows at a slower pace, once a minute at most: finding what
to tidy asks git about every worktree, and a folder a session is writing to changes every few
seconds.

## Theme and language

Both are switches at the foot of the page, remembered by the browser and never sent anywhere. The
theme follows the system unless it is set to light or dark, and changes with it while the page is
open. The language starts on the browser's, English or French.

## Checks and releases

CI checks the formatting, lints, type-checks, runs the tests, holds the code to its code-atlas
baseline and builds, then runs a smoke test of the built server: it points
the CLI at a fixture Claude folder and asserts the page comes up, the project and its memory are
read back, a cross-site request and a request addressed to a foreign host are both refused, and
nothing in the folder was written to.

A release is a tag. Pushing a `v*` tag verifies it matches `package.json`, attaches the tarball to
a GitHub Release, and publishes to npm with provenance through trusted publishing. No token is
stored anywhere.
