<p align="center">
  <img src="docs/media/banner.png" alt="Claude Context Viewer: see what Claude Code actually loads into a session" width="100%">
</p>

# Claude Context Viewer

**See what Claude Code actually loads into a session.** Every injected layer, per project and per
session, down to the exact text, the window as the API measured it, and whether the auto-memory
around it still holds together.

![licence MIT](https://img.shields.io/badge/licence-MIT-1a1a19)
![node >= 20](https://img.shields.io/badge/node-%3E%3D20-1a1a19)
![zero dependencies](https://img.shields.io/badge/dependencies-0-1a1a19)
![runs on 127.0.0.1](https://img.shields.io/badge/runs%20on-127.0.0.1-1a1a19)
![writes nothing](https://img.shields.io/badge/writes-nothing-b5502e)

```bash
npx claude-context-viewer
```

[![The project list. It opens on what needs a look, then lists one folder per working directory, with the worktrees of a checkout folded under it.](docs/media/projects.png)](docs/media/projects.png)

<sup>Every screenshot here is taken against an example folder of invented projects.</sup>

## Why

`/context` in the terminal gives a token total per layer, for the session you are sitting in. This
reads the transcripts on disk instead. So it works for any session, past or present, across every
project on the machine, and it shows the **contents** of each layer, not only its size.

Which answers questions the total cannot:

- **How full did that session get, and what filled it?** Every reply is recorded with the tokens its
  request was sent. The curve of a whole session, compactions included, is sitting in its transcript.
- **Why is my `CLAUDE.md` not being read?** A file that exists and is never loaded is a different
  problem from one that is missing. Only the two side by side tell you which you have.
- **What is my auto-memory costing me?** `MEMORY.md` is loaded on every single session, up to a cap.
  Its size is a fixed cost, and what sits past the cap is never seen.
- **Which memory is broken?** A `[[link]]` to a memory that was never written, a file with no line
  in the index, a `type:` written where it is read as no type at all.
- **What did that sub-agent read?** A sub-agent fills a window of its own and only its final report
  comes back. Its transcript is the only record, and it is in the project folder.

## Install

Nothing to install:

```bash
npx claude-context-viewer
```

Or keep it around, under its full name or the shorter `ccv`:

```bash
npm i -g claude-context-viewer
```

It serves `http://127.0.0.1:4700` and opens it in your default browser. Run it again and it opens
the copy already running; if something else holds the port, it takes the next free one. Node 20 or
newer, no runtime dependencies, and nothing leaves the machine.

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

## The page

It never writes. Every repair it suggests is a prompt, to copy into Claude Code or to open in a new
session of the desktop app.

It follows the system's light or dark theme. The switch at the foot of the page forces one or the
other, next to the one for the language (English or French).

- **Welcome.** Pick a Claude folder, and three short lessons with diagrams: how the starting stack
  is assembled, how a conversation fills the window until it is compacted, and what a token is.
- **Projects.** Opens on what needs a look: folders to tidy, memories that do not add up, indexes
  close to their cap. Then one row per working directory, the worktrees of a checkout folded under
  it, and what the newest session held at its first request. <kbd>⌘K</kbd> or
  <kbd>Ctrl</kbd> <kbd>K</kbd> goes to a project by name from any page.
- **Project.** Five tabs, each with its own address. _Instructions_: every file that can put
  instructions into a session, next to whether it ever did. _Memory_: below. _Skills & agents_:
  what a session is offered, weighed by its description. _Sessions_: each with its measured window.
  _Other files_: sub-agent transcripts, spilled tool results, whatever else the folder holds.
- **Session.** The window, then every layer down to the exact text. Below.
- **Cleanup.** What in the Claude folder is probably no longer needed, each with a box to leave it
  out, and a prompt that moves the rest to the trash.

### A session

[![A session: the window measured by the API at every request, with two compactions marked.](docs/media/session.png)](docs/media/session.png)

A session opens on the window as the API measured it: how full it is now, how full it has been,
what it held at the first request, and a curve of every request with each compaction marked. Below
it, what the window holds now, in the order the model reads it, with the heaviest tool results
named. Then the layers: the system prompt block by block, the `CLAUDE.md` files, the memory index,
the schema of every tool (MCP tools grouped by server), the skill and sub-agent listings, the hooks
that injected context, and everything the work dragged in. A search runs over all the loaded text,
and the stack can be compared with the one the previous session was given.

### A project's memory

[![The memory tab: the index against its load cap, then every memory file, each problem said on the row of the file it is about.](docs/media/memory.png)](docs/media/memory.png)

The list comes first: every file in `memory/` with its type, its description and its weight, and
`MEMORY.md` on top, measured against the cap that cuts it (200 lines or 25 KB). What does not add
up is said on the row it is about: a `[[link]]` to nothing, a file the index does not list, an
index line pointing at a file that is gone, a frontmatter that stops a file working. Three buttons
write the prompts: **Fix these** repairs the shape, **Audit** asks Claude for contradictions, stale
facts and duplicates, **Promote** sorts what belongs in `CLAUDE.md`, a rule or the docs instead.

What each page shows in full, and where the data comes from, is in the
[reference](https://github.com/Vincweb/claude-context-viewer/blob/main/docs/reference.md).

## On the terminal

The same findings without the page, for a quick look, a script or a hook.

| Command              | What it does                                                                                         |
| -------------------- | ---------------------------------------------------------------------------------------------------- |
| `doctor`             | One-screen check-up: what to tidy, broken memory, indexes near their cap, what descriptions cost.    |
| `sessions [project]` | A project's sessions with the window the API measured: at the last request and at its fullest.       |
| `context [session]`  | One session: the measured window request after request, what it holds now, the weight of each layer. |
| `why <file>`         | Whether a `CLAUDE.md`, a rule or a memory file is loaded, when, and for which projects.              |
| `memory [project]`   | What does not add up in a project's memory. `--all` counts every project.                            |
| `fix [project]`      | The prompt that repairs it, run in a Claude session you drive.                                       |
| `audit [project]`    | Asks Claude for contradictions, stale facts and duplicates in the memory.                            |
| `promote [project]`  | Asks Claude which memories belong in the repository instead. It proposes, and changes nothing.       |
| `cleanup`            | What the cleanup page finds, grouped by why.                                                         |

`ccv <command> --help` lists a command's options. The ones worth knowing: `--json` for
machine-readable output, `--home` for another Claude folder, `--prompt` to print a prompt instead
of running it, `--run` for a report from a read-only `claude -p` run, `--open` to open the prompt
in the Claude app. A project is a directory (the current one by default), a folder name under
`projects/`, or a project's name; a session is its id or the start of it. The terminal output and
the prompts are in English; only the page offers French. Each command in full is in the
[reference](https://github.com/Vincweb/claude-context-viewer/blob/main/docs/reference.md#on-the-terminal).

`doctor`, `cleanup` and `memory` exit 1 when they find something and 0 when they do not, so they
fit a hook or a scheduled check. `why` reads like `grep`: 0 when at least one project loads the
file, 1 when none does. A command line that cannot be run as typed exits 2.

## What it cannot tell you

The window is **measured**: the API counts the tokens of every request, and the transcript keeps
the count. Everything smaller is **weighed**: a layer, a file or a tool result is its characters
over four, marked `≈`. Weights rank the parts against each other. They are a lower bound and do
not add up to the measure.

- **Each layer is recorded bare.** What is missing is the wrapping Claude Code puts around a layer
  before sending it (the reminder tags, the sentence that introduces a listing) and the prose of
  the few layers recorded only as settings.
- **Not everything in the window can be weighed.** Sealed thinking and images count in the measure
  and have no text to weigh. The page shows that share as not weighed rather than hiding it.
- **Which individual memories were recalled is recorded nowhere.** The fixed cost of `MEMORY.md`
  is known; the memories that fired show up only when Claude opened one as a file.
- **A sub-agent's window is its own.** It is left out of its session's measure, and read from its
  own transcript.

Nothing is written. The server binds `127.0.0.1`, refuses cross-site requests, and answers only to
`localhost`, an IP address or the name given to `--host`, so a page that rebinds its own domain to
`127.0.0.1` cannot read it either. Transcripts hold whatever was said and pasted into a session.

## Development

```bash
pnpm install
pnpm dev          # API from source on :4700, Vite on :4701
pnpm test         # unit tests, node:test through tsx
pnpm check        # lint, type-check, test, build
pnpm format       # prettier
```

The server is plain `node:http` with no framework; the page is React and Tailwind, with TanStack
Query for the reads. `src/server` reads the transcripts, `src/client` draws them, and `src/shared`
holds the types and the routes both ends agree on. CI runs the checks, then a smoke test of the
built server against a fixture Claude folder. A release is a `v*` tag, published to npm with
provenance through trusted publishing.

## Licence

MIT © Vincent Caudron

A personal tool, not affiliated with or endorsed by Anthropic.
