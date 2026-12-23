import type { FixContext } from '../fixPrompt'
import type { CleanupFinding } from '../../shared/types'
import type { DeleteContext } from '../deletePrompt'

/**
 * Every word the page shows, in English. The French file mirrors this object key for key — the
 * type check is what keeps the two in step. Strings that need a number or a name are functions.
 */
export const en = {
  locale: 'en-GB',

  titles: {
    cleanup: 'Cleanup — Claude Context Viewer',
    welcome: 'Claude Context Viewer — every layer a session loads',
    projects: 'Projects — Claude Context Viewer',
    project: 'Project — Claude Context Viewer',
    session: 'Session layers — Claude Context Viewer',
  },

  header: {
    project: 'project',
    cleanup: 'cleanup',
    changeFolder: 'change folder',
  },

  footer: {
    license: 'MIT licence',
    author: 'by Vincent Caudron',
    language: 'Language',
    localOnly: 'reads your transcripts locally, writes nothing',
  },

  theme: {
    label: 'Theme',
    names: { system: 'Follow the system', light: 'Light', dark: 'Dark' },
  },

  viewer: { label: 'View', rendered: 'Rendered', source: 'Source' },

  link: {
    title: 'Linked file',
    open: 'Follow links to files on disk',
    back: 'Back',
    at: 'at',
    anchor: (fragment: string) => `the link pointed at #${fragment}; the whole file is shown`,
    missing: 'Nothing on disk at that path. The link is stale, or the file was renamed.',
    binary: 'Not text — nothing useful to show here.',
    'too-large': 'Larger than 256 kB, so it is not read.',
    unreadable: 'That path could not be read.',
    directory: (n: number) => `A directory — ${n} entries. Pick one to read it.`,
    empty: 'An empty directory.',
    external: 'opens in a new tab',
  },

  ui: {
    reading: (what: string) => `Reading ${what}…`,
    couldNotRead: 'Could not read that.',
    worktree: 'worktree',
    backToProjects: 'All projects in this folder',
    backToProject: 'Back to this project',
    backToPicker: 'Choose another Claude folder',
  },

  format: { daysAgo: (n: number) => `${n}d ago` },

  groups: {
    system: {
      title: 'System prompt',
      short: 'System prompt',
      hint: 'Who Claude is told it is. The same for every session on this client and model.',
    },
    instructions: {
      title: 'Your instructions',
      short: 'Your instructions',
      hint: 'CLAUDE.md files and the auto-memory index — the part you control.',
    },
    capabilities: {
      title: 'What it can reach for',
      short: 'Capabilities',
      hint: 'Tool schemas, skills, MCP servers and sub-agents. Usually the heaviest layer.',
    },
    session: {
      title: 'This session',
      short: 'This session',
      hint: 'Model, environment, output style and the per-turn reminders.',
    },
    runtime: {
      title: 'Pulled in while working',
      short: 'While working',
      hint: 'Files read and edited, directory listings, plans, queued prompts. Where the context goes.',
    },
  },

  welcome: {
    tagline:
      'Every Claude Code session opens on a stack of context you never see, and fills a window you only hear about when it overflows. This reads the transcripts on disk and shows both: the stack layer by layer, down to the exact text, and the window as the API measured it, request after request.',
    inside: 'what you will find',
    finds: [
      {
        title: 'The window, measured',
        text: 'What each request really sent, the compactions on the curve, and the tool results that weigh the most.',
      },
      {
        title: 'The stack, layer by layer',
        text: 'System prompt, CLAUDE.md files, memory index, tools and MCP schemas: each one weighed, each one readable.',
      },
      {
        title: 'The memory, checked',
        text: 'Broken links, files missing from the index, a MEMORY.md cut at 200 lines, with the prompt that fixes them.',
      },
    ],
    terminal: 'Also from the terminal:',
    chooseFolder: 'choose a Claude folder',
    loadingHomes: 'the Claude folders on this machine',
    default: 'default',
    cowork: 'Cowork session',
    projectFolders: 'project folders',
    withMemory: (n: number, when: string) => `${n} with memory · last active ${when}`,
    orName: 'Or name another folder',
    placeholder: '~/.claude-work',
    checking: 'Checking…',
    open: 'Open',
    refused: 'that folder was refused',
    privacy:
      'Everything stays on this machine: the server binds to localhost, writes nothing, and refuses requests from other pages.',
    threeThings: 'three things worth knowing',
    threeThingsIntro:
      'The numbers on the pages that follow make more sense with a picture of what they measure: how the prompt is put together, what a conversation does to it, and what a token is.',
    lesson1: {
      title: 'The system prompt is a stack, sent once',
      p1: 'Before your first message leaves, Claude Code assembles one long text and puts it ahead of it: who the model is and how it should behave, then the instructions it found on disk, then the names of everything it can reach for, then the facts of this session.',
      p2a: 'You write one of those layers — ',
      p2b: ' and the memory index. The rest is fixed by the client, the model and the tools you have connected, and it is usually the heaviest part.',
    },
    lesson2: {
      title: 'A conversation is a box that fills up',
      p1: 'The model has no memory between turns. Each time you send a message, the whole conversation is sent again — the startup stack, everything you said, everything Claude answered, every file it read along the way. That is the context window, and it is finite.',
      p2: 'As it fills, the room left for a reply shrinks. When it gets tight, Claude Code folds the older turns into a summary and continues from there. The startup stack never leaves: it is paid on every single turn, which is why its size is worth knowing. A session page draws that filling as a curve, from what the API counted.',
    },
    lesson3: {
      title: 'A token is a piece of text, not a word',
      p1: 'Models read and write in tokens — chunks of a few characters that the tokenizer learned from frequency. Common words are one token; rare words, names and code break into several. Everything a window holds, and everything you pay for, is counted in them.',
    },
  },

  stack: {
    eyebrow: 'what one session carries, top to bottom',
    hints: {
      system: 'set by the client and the model',
      instructions: 'CLAUDE.md + memory index',
      capabilities: 'tools, skills, MCP, sub-agents',
      session: 'model, cwd, output style',
      runtime: 'files read & edited, growing',
    },
    caption1: 'assembled once, sent as one text',
    caption2: 'ahead of your first message — before a word is typed',
    aria: 'Five layers read top to bottom: the system prompt, then your instructions, then the capabilities on offer, then this session’s settings — these four are assembled once and sent as one text ahead of your first message — and under them the context pulled in while working, which keeps growing.',
  },

  assembly: {
    eyebrow: 'one request, top to bottom',
    toModel: '→ the model',
    firstMessage: 'Your first message',
    example: 'Where are we on this project?',
  },

  context: {
    eyebrow: 'one window, four moments',
    moments: [
      {
        label: 'the session opens',
        note: 'the startup stack is already there — nothing has been typed',
      },
      {
        label: 'a few turns in',
        note: 'each turn adds your message, Claude’s answer, and every file it read',
      },
      {
        label: 'near the limit',
        note: 'all of it is resent on every turn — what is left is room to reply',
      },
      {
        label: 'after compaction',
        note: 'older turns fold into a summary; the stack stays, the work goes on',
      },
    ],
    compaction: '↓ compaction',
    legend: {
      startup: 'the startup stack',
      you: 'what you typed',
      claude: 'what Claude answered',
      files: 'files & tool results',
      summary: 'summary of older turns',
      free: 'room left for the reply',
    },
    aria: 'The same fixed-size box four times: when the session opens only the startup stack is in it; a few turns in, messages, replies and files read fill it further to the right; near the limit little room is left; after compaction the older turns are replaced by a short summary and room is freed.',
  },

  token: {
    eyebrowSentence: 'a sentence, the way a model sees it',
    // An illustrative split: pieces, not words, and not letters. A real tokenizer cuts differently.
    pieces: [
      'Every',
      ' CLA',
      'UDE',
      '.md',
      ' is',
      ' token',
      'ized',
      ' before',
      ' Claude',
      ' reads',
      ' it',
      '.',
    ],
    piecesFor: (pieces: number, chars: number) => [`${pieces} pieces`, ` for ${chars} characters.`],
    explain:
      'A frequent word is one piece; a rare one, a name, a file extension come apart into several. The cuts drawn here are illustrative — a real tokenizer picks its own, and code or another language costs more pieces per word.',
    eyebrowCount: 'how a text is weighed',
    characters: (n: number) => `${n} characters`,
    tokens: (n: number) => `≈ ${n} tokens`,
    ruleTitle: 'Measured, or weighed.',
    ruleExplain:
      'A figure with no sign is what the API counted for a request: the window, its peak, the curve. A figure with ≈ is a text weighed at characters ÷ 4 — a layer, a file, a memory — because the API gives one total per request, not what each part of it weighs. Four characters per token is a fair average for English prose; it runs a little generous on code and a little short on other languages.',
  },

  projects: {
    loading: 'the project folders',
    diagram: {
      eyebrow: 'how the Claude folder is laid out',
      root: 'the folder you chose',
      folder: 'one folder per working directory — its path, every separator turned into a dash',
      transcript: 'one transcript per session; this is what the tool reads',
      memoryDir: 'the auto-memory of that project',
      index: 'the index — its first 200 lines or 25 KB load at the start of every session',
      memoryFile: 'one memory per file, recalled when it looks relevant',
      worktree: 'a git worktree: its own transcripts, but the memory of the checkout it came from',
      temporary: 'a headless run: a throwaway directory per invocation, hidden by default',
    },
    title: 'Projects',
    intro:
      'One folder per working directory Claude Code has run in. A git worktree gets its own transcripts but reads the memory of the checkout it came from — open one to see which.',
    count: (shown: number, total: number) => `${shown} of ${total} project folders`,
    filterPlaceholder: 'Filter by name or path',
    filterAria: 'Filter projects by name or path',
    includeTemporary: (n: number) => `include ${n} temporary`,
    columns: {
      project: 'Project',
      sessions: 'Sessions',
      memory: 'Memory',
      transcripts: 'Transcripts',
      lastActive: 'Last active',
      start: 'At the start',
    },
    startHint:
      'What its newest session held at its first request, as the API measured it: the whole starting stack and the first prompt.',
    organised: 'How the Claude folder is organised',
    chips: { all: 'All', memory: 'With memory', look: 'To look at' },
    chipsAria: 'Which projects to show',
    worktrees: (n: number) => (n === 1 ? '1 worktree' : `${n} worktrees`),
    worktreesHold: (sessions: number) => (sessions === 1 ? '1 session' : `${sessions} sessions`),
    look: {
      title: 'to look at first',
      loading: 'Looking for what does not add up…',
      none: 'Nothing to report: no folder to tidy, and every memory adds up.',
      tidy: (n: number) => (n === 1 ? '1 folder to tidy' : `${n} folders to tidy`),
      tidyHint: 'worktrees gone, empty folders, copies of a memory',
      openCleanup: 'Open the cleanup',
      problems: (n: number) =>
        n === 1
          ? '1 thing in its memory does not add up'
          : `${n} things in its memory do not add up`,
      cut: (lines: number) => `MEMORY.md is cut: 200 lines loaded of ${lines}`,
      near: (lines: number) => `MEMORY.md at ${lines} of 200 lines`,
      more: (n: number) => (n === 1 ? 'and 1 more project' : `and ${n} more projects`),
    },
    palette: {
      open: 'Go to a project',
      placeholder: 'Go to a project…',
      none: 'No project by that name.',
      hint: '↑ ↓ to choose, Enter to open',
    },
    temporary: 'temporary',
    pause: 'Pause',
    resume: 'Resume',
    pauseHint: 'Pause live updates: changes on disk are counted but the page stays as it is',
    resumeHint: (n: number) =>
      `Resume live updates${n > 0 ? ` and take in ${n} changed folder${n > 1 ? 's' : ''}` : ''}`,
    memoryOnly: 'memory only',
    inferredPath: 'No session to read this path from: it was found on disk from the folder name.',
    worktreeGone: 'worktree removed',
    folderGone: 'folder removed',
    update: 'Update',
    upToDate: 'Up to date',
    upToDateHint: 'Nothing has changed on disk since this was read.',
    watchOff: 'Not following this folder',
    watchOffHint:
      'This folder cannot be watched, so a change on disk goes unnoticed. Reload the page to read it again.',
    updateHint: (n: number) =>
      `${n === 1 ? '1 project folder has' : `${n} project folders have`} changed on disk. The table takes ${n === 1 ? 'it' : 'them'} in when the bar runs out, or now if you click.`,
    nothingMatches: (query: string | null) =>
      query ? `Nothing matches “${query}”.` : 'Nothing matches that.',
    hiddenNote: (n: number) =>
      `${n} folders under the system temp directory are hidden. They come from tools driving the CLI headlessly — each run gets a throwaway directory, so one project folder is left behind per invocation.`,
  },

  remove: {
    button: 'Remove this folder',
    title: 'Remove this project folder',
    intro:
      'This page writes nothing and deletes nothing. Below is a prompt: paste it into Claude Code and it will check the folder, then remove it — you see the listing before anything goes.',
    what: 'what this folder is',
    whatText:
      'A project folder holds only what Claude Code recorded about running in a directory: the transcripts, and the auto-memory written for that project. It is not the repository. Removing it leaves the working directory and its CLAUDE.md files exactly as they are, and Claude Code makes a fresh folder the next time it runs there.',
    goes: 'what would go',
    transcripts: (n: number, size: string) =>
      n === 1 ? `1 transcript, ${size}.` : `${n} transcripts, ${size}.`,
    noTranscripts: 'No transcripts. Nothing was ever recorded here.',
    memoryWarning: (n: number) =>
      `${n} memory files, plus the index. Auto-memory is written a fact at a time over weeks and exists nowhere else — read it before you agree to this.`,
    memoryNone: 'No memory files of its own, so nothing recalled in a session is at stake.',
    memoryElsewhere: (root: string) =>
      `The memory these sessions read lives at ${root}, which belongs to another project and is not touched.`,
    cwdGone:
      'The directory these sessions ran in is no longer on disk, so this folder records work on something that is already gone.',
    cwdHere: (cwd: string) => `The directory these sessions ran in, ${cwd}, stays untouched.`,
    promptLabel: 'the prompt',
    copy: 'Copy the prompt',
    copied: 'Copied',
    steps: 'Open a terminal, start Claude Code, paste the prompt:',
    prompt: (p: DeleteContext) => {
      const lines = [
        'Remove this Claude Code project folder:',
        p.folder,
        '',
        'First list what is in it and show me, because the only real risk here is removing the wrong folder. It should hold:',
        p.sessions === 0
          ? '- no transcript at all'
          : p.sessions === 1
            ? `- 1 transcript (.jsonl), ${p.size} in total`
            : `- ${p.sessions} transcripts (.jsonl), ${p.size} in total`,
        p.memoryFiles > 0
          ? `- a memory/ folder with ${p.memoryFiles} memory files and an index`
          : '- a memory/ folder with no memory files in it, or none at all',
        '- possibly one subdirectory per session, holding sub-agent transcripts, tool results spilled to disk, workflow runs or published artifacts',
        '',
        p.sessions === 0 && p.memoryFiles === 0
          ? 'The folder is empty, so removing it destroys no record of any session. It is the leftover folder itself and nothing more.'
          : 'What removing it destroys, with no way back: the record of what was said in those sessions, and of which CLAUDE.md files and context layers were loaded into them.',
      ]
      if (p.memoryFiles > 0)
        lines.push(
          `It also destroys ${p.memoryFiles} auto-memory files. Those were written one fact at a time and exist nowhere else — read them out to me first and stop, so I can decide whether to keep any.`,
        )
      if (p.memoryElsewhere)
        lines.push(
          `It does not touch the memory these sessions actually read, which is at ${p.memoryElsewhere} and belongs to another project.`,
        )
      lines.push(
        '',
        p.cwd && p.cwdExists
          ? `What it must not touch: ${p.cwd}. That is the working directory itself, with its own CLAUDE.md files. Do not go near it.`
          : p.cwd
            ? `The working directory it recorded, ${p.cwd}, is no longer on disk, so nothing outside the folder above is involved.`
            : 'No transcript here records a working directory, so nothing outside the folder above is involved.',
        '',
        'Delete it only if the listing matches what I described. If it holds anything else, stop and tell me. When you are done, say what was removed.',
      )
      return lines.join('\n')
    },
  },
  extras: {
    loading: 'the rest of the project folder',
    how: 'what else is in this folder',
    howText:
      'The sessions tab lists the transcripts and the memory tab the memories. This is everything those two skip: a session that spawned sub-agents keeps their transcripts in a subdirectory of its own, a tool result too large to sit inline is spilled to a file beside it, and workflows, published artifacts, hook output and the desktop app’s own markers land here too.',
    subagentNote:
      'A sub-agent runs a context window of its own, and only its final report comes back to the session that spawned it — so none of what it read is counted in that session’s figures. Its transcript is the only place that work is recorded.',
    total: (files: number, size: string) => `${files} files, ${size} in total.`,
    empty: 'Nothing else in this folder.',
    emptyHint:
      'Only the transcripts and the memory folder, both listed on the other tabs. No sub-agent ran here, and no tool result was large enough to be spilled to disk.',
    kinds: {
      subagent: 'Sub-agent transcripts',
      'tool-result': 'Spilled tool results',
      workflow: 'Workflow runs',
      artifact: 'Published artifacts',
      hook: 'Hook output',
      index: 'Session index',
      released: 'Desktop app markers',
      other: 'Everything else',
    },
    hints: {
      subagent: 'one per agent spawned, with the type it ran as and what it was asked to do',
      'tool-result': 'written to disk instead of into the conversation, and referenced from it',
      workflow: 'the script of a workflow run and what each of its agents returned',
      artifact: 'a page published from a session, kept beside its transcript',
      hook: 'context a hook added, saved next to the turn it was added on',
      index: 'a listing of this folder’s sessions, written by the client',
      released: 'a note that the desktop app let go of a session, and why',
      other: 'nothing this page recognises — worth a look',
    },
    truncated: 'The walk stopped at its file cap — there may be more further down.',
  },
  project: {
    loading: 'the project',
    sessionsRecorded: 'sessions recorded',
    memoryFiles: 'memory files',
    linesInIndex: 'lines in MEMORY.md',
    thingToFix: 'thing to fix',
    thingsToFix: 'things to fix',
    tabs: {
      instructions: 'Instructions',
      memory: 'Memory',
      tools: 'Skills & agents',
      sessions: 'Sessions',
      files: 'Other files',
    },
    sessionsHow: 'what a session is',
    sessionsWhat:
      'One run of Claude Code in this directory, recorded in a single file named by its id. It holds everything that was said and everything that was injected: the layers of the prompt, the files read, the tool results. Open one to see those layers weighed.',
    sessionsSpan:
      'A session is not a day of work. Resuming one appends to the same file, so it can run across several days, move between git branches and cross a CLI upgrade on the way. The branch below is the one it started on; the window is the one the API measured at its last request.',
    columns: {
      session: 'Session',
      window: 'Window, measured',
      compacted: 'Compacted',
      model: 'Model',
      size: 'Size',
      lastActive: 'Last active',
    },
    peak: (tokens: string) => `peak ${tokens}`,
  },

  cleanup: {
    title: 'Cleanup',
    intro:
      'What in this Claude folder is probably no longer needed. Each item is a suggestion: untick what you keep, then paste the prompt into Claude Code. This page moves and deletes nothing itself.',
    loading: 'Looking for leftovers…',
    none: 'No folder to tidy: each has a directory, a session or a memory in use.',
    entry: 'Cleanup',
    memoryTitle: 'Memory to repair',
    memoryText:
      'Memories Claude misses or misreads: broken links, files left out of the index, an index too long, malformed frontmatter. Open the project’s Memory tab for the detail, the fix and the contradiction audit.',
    memoryKinds: {
      'broken-link': 'broken links',
      orphan: 'left out of the index',
      'dead-index': 'index lines with no file',
      'index-cut': 'index too long',
      'no-frontmatter': 'no frontmatter',
      'no-name': 'no name:',
      'name-not-slug': 'name: not a slug',
      'name-off-filename': 'name: off the filename',
      'no-description': 'no description:',
      'type-at-root': 'type: misplaced',
      'no-type': 'no type',
      'unknown-type': 'unknown type',
    },
    memoryOpen: 'view and fix',
    memoryIssues: (n: number) => `${n} problem${n > 1 ? 's' : ''}`,
    kinds: {
      empty: {
        title: 'Empty folders',
        text: 'No session and no memory: nothing is lost.',
      },
      'worktree-gone': {
        title: 'Removed worktrees',
        text: 'The worktree is gone; only its transcripts are left. Its memory lives with the checkout and is untouched.',
      },
      'folder-gone': {
        title: 'Vanished directories',
        text: 'The directory these sessions ran in is gone, and no other project looks like where it went.',
      },
      moved: {
        title: 'Memory to move',
        text: 'The directory is gone, but a project of the same name exists elsewhere: the memory belongs there.',
      },
      'duplicate-memory': {
        title: 'Duplicated memory',
        text: 'This folder mostly holds copies of another, newer one’s memories.',
      },
      'stale-worktree': {
        title: 'Idle worktrees',
        text: 'Still on disk, idle for more than two weeks, and git says nothing would be lost.',
      },
    },
    to: 'to',
    shared: (names: string[]) => `shared: ${names.join(', ')}`,
    selected: (n: number) =>
      n === 0 ? 'Nothing ticked' : n === 1 ? '1 item ticked' : `${n} items ticked`,
    promptLabel: 'the prompt',
    copy: 'Copy the prompt',
    copied: 'Copied',
    steps: 'Open a terminal, start Claude Code, paste the prompt:',
    prompt: (home: string, findings: CleanupFinding[], day: string) => {
      const folder = (slug: string) => `${home}/projects/${slug}`
      const trash = `~/.Trash/claude-cleanup-${day}/`
      const line = (one: CleanupFinding) => {
        switch (one.kind) {
          case 'empty':
            return `- ${folder(one.slug)}: no session and no memory. Move it to the trash.`
          case 'worktree-gone':
            return `- ${folder(one.slug)}: transcripts of the worktree ${one.cwd ?? ''}, which is gone. Its memory lives with the checkout. Move the folder to the trash.`
          case 'folder-gone':
            return `- ${folder(one.slug)}: the directory ${one.cwd ?? '(unknown)'} is gone.${one.memoryFiles > 0 ? ` It holds ${one.memoryFiles} memory file(s): read them and tell me if any is worth keeping before moving it.` : ''} Move it to the trash.`
          case 'moved':
            return `- ${folder(one.slug)}: the directory ${one.cwd ?? '(unknown)'} is gone; the same repository seems to be ${one.target?.cwd ?? ''} (${folder(one.target?.slug ?? '')}). Move its ${one.memoryFiles} memory file(s) into ${folder(one.target?.slug ?? '')}/memory/: copy the missing files, keep the newer of any present on both sides, add the missing lines to MEMORY.md and fix paths naming the old location. Then move ${folder(one.slug)} to the trash.`
          case 'duplicate-memory':
            return `- ${folder(one.slug)}/memory: copies of the newer memories in ${folder(one.target?.slug ?? '')} (shared: ${one.shared.join(', ')}). Compare the shared files, carry over what the other lacks, then move ${one.sessions > 0 ? 'this memory/ folder' : `the folder ${folder(one.slug)}, which has no session,`} to the trash.`
          case 'stale-worktree':
            return `- ${one.cwd ?? ''}: idle worktree, no change and no commit missing from the remotes. Check again with git status and git rev-list HEAD --not --remotes, remove it with git worktree remove (no --force) from its repository, then move ${folder(one.slug)} to the trash.`
        }
      }
      return [
        `Tidy up the Claude Code folder ${home}.`,
        '',
        `Before each step, check the situation is still as described and show me what you are about to do. Delete nothing for good: "move to the trash" means move into ${trash}.`,
        '',
        ...findings.map(line),
        '',
        'End with a summary of what was done and what was left, and why.',
      ].join('\n')
    },
  },
  api: {
    title: 'What actually goes to the API',
    hint: (requests: number, shapes: number) =>
      `${requests} request${requests > 1 ? 's' : ''}, ${shapes} distinct shape${shapes > 1 ? 's' : ''} (system prompt + tools). Below, the shape of the last request, as sent.`,
    last: 'Last request',
    effort: (value: string) => `effort ${value}`,
    maxTokens: (n: number) => `${n.toLocaleString('en')} max tokens`,
    block: (n: number) => `system block ${n}`,
    tools: (n: number) => `${n} tool${n > 1 ? 's' : ''}`,
    total: (system: string, tools: string) =>
      `System prompt ≈${system}, tool definitions ≈${tools}.`,
    noShape: 'The shape of the last request was not recorded.',
  },
  claude: {
    open: 'Open in Claude Code',
    opened: 'Opened',
    tooLong: 'Too long for a link: copy the prompt.',
    failed: (reason: string) => `The Claude app did not open (${reason}).`,
    hint: 'The button opens a session in the Code tab of the Claude app, with the prompt ready to send. The app asks you to confirm the folder, and nothing is sent until you send it.',
  },
  promote: {
    title: 'Promote to the project',
    button: 'Promote',
    text: 'Memory is local to this machine, capped, and never reviewed. A decision that holds for the whole project belongs in the repository, versioned and shared: CLAUDE.md, a .claude/rules rule, or the docs. This prompt asks Claude to sort every memory and propose the moves, changing nothing until you agree. What stays in memory is personal preference and one-off cases, which go stale.',
    label: 'promotion prompt',
    readOnly:
      'Read-only run: you cannot change anything. Return the sorting and the proposed changes only.',
    prompt: (root: string, files: number, cwd: string | null) =>
      [
        `Sort this project's auto-memory: ${root} (MEMORY.md and the ${files} .md files next to it).`,
        cwd
          ? `The repository is ${cwd}.`
          : 'The repository is no longer on disk: propose anyway, without checking.',
        '',
        'Principle: memory is local to this machine, capped, and never reviewed. What holds for the project over time should live in the repository, versioned and shared with the team. Only personal preferences and one-off cases stay in memory.',
        '',
        'Read every memory in full, then the repository’s CLAUDE.md, its .claude/rules/ and its existing docs. Put each memory in one of these groups:',
        '1. Lasting project rule: a convention, constraint or architecture decision anyone working on the repository must follow. Move it to CLAUDE.md, or to .claude/rules/<topic>.md with `paths:` when it only concerns part of the code.',
        '2. Useful project knowledge: how a system works, a procedure, a known pitfall. Put it in the repository’s docs (an existing file when there is one), with a CLAUDE.md line pointing to it if needed.',
        '3. Keep in memory: a personal preference, or a one-off case (a ticket, a PR, an incident). For one-off cases, flag the ones finished or stale, to remove.',
        '',
        'Rules:',
        '- Check in the code and with git that a rule still holds before promoting it; a memory the code contradicts goes to group 3 as stale.',
        '- Promote nothing personal or sensitive: people’s names, opinions about colleagues, credentials, private internal URLs. The repository is shared.',
        '- CLAUDE.md loads in every session: keep it short, merge with what is already there, do not duplicate. Prefer a scoped rule or the docs for anything long.',
        '- Rewrite promoted text for a reader without the context: the rule, then the reason in one sentence, no “the user said” or conversation dates.',
        '',
        'First return a table: file, group, proposed destination, one-line reason. Then, for each destination, the exact text to add or the diff. Then the memories to remove and the MEMORY.md lines to delete.',
        '',
        'Change nothing until I approve. Then apply only what I approved, move removed memories to ~/.Trash instead of deleting them, and keep MEMORY.md up to date.',
      ].join('\n'),
  },
  audit: {
    title: 'Contradiction audit',
    button: 'Audit',
    text: 'This page’s automatic checks are about shape: links, index, frontmatter. They cannot see two memories that contradict each other, or a fact the code has since proved wrong. Only Claude can read that: this prompt asks it to reread everything, check it against the repository, then propose fixes without changing anything until you agree.',
    readOnly:
      'Read-only run: you cannot change anything. Return the report only, with the fixes you propose.',
    label: 'audit prompt',
    prompt: (root: string, files: number, cwd: string | null) =>
      [
        `Audit this project's auto-memory: ${root} (MEMORY.md and the ${files} .md files next to it).`,
        '',
        'Read every one of them in full, then look for:',
        '1. Contradictions: two memories that say the opposite, or an instruction that replaces another without saying so.',
        cwd
          ? `2. Stale facts: anything a memory says about the code, files, branches, tools or people that the repository at ${cwd} now contradicts. Check the code and git before concluding.`
          : '2. Stale facts: anything a memory says that is plainly no longer true. Say what would confirm it.',
        '3. Duplicates: several memories that say the same thing, to merge.',
        '4. Memories that no longer serve: finished work, an instruction too vague to guide anything.',
        '',
        'For each point, name the files with a short quote, say what is true today when you can check it, and propose a precise fix: rewrite, merge or remove.',
        '',
        'Change nothing until I approve. Then apply only what I approved, move removed files to ~/.Trash instead of deleting them, and keep MEMORY.md up to date.',
      ].join('\n'),
  },
  inventory: {
    loading: 'Listing skills and agents…',
    intro: (n: number, total: string) =>
      `${n} item${n > 1 ? 's' : ''} a session in this directory can be offered. Their descriptions are in context from the start, ≈${total} in all; the rest is read only when used.`,
    noAgentMemory: 'No sub-agent memory on disk.',
    kinds: {
      skill: 'Skills',
      agent: 'Sub-agents',
      command: 'Commands',
      style: 'Output styles',
      'agent-memory': 'Sub-agent memory',
    },
    scopes: { user: 'user', project: 'repository', plugin: 'plugin' },
  },
  memory: {
    origin: {
      written: (when: string | null) => (when ? `Written (${when}) by` : 'Written by'),
      gone: (id: string) => `session ${id}, no longer on disk`,
      from: 'from',
    },
    issues: {
      'broken-link': 'points at a memory that does not exist',
      orphan: 'not listed in MEMORY.md — only recalled by luck',
      'dead-index': 'listed in MEMORY.md but missing from disk',
      'no-frontmatter': 'no frontmatter at all — no name, no description, no type',
      'no-name': 'no name: — no [[link]] can ever reach it',
      'name-not-slug': 'its name: is a sentence, not a slug',
      'name-off-filename': 'its name: and its filename disagree',
      'no-description': 'no description: — nothing to judge it by at recall time',
      'type-at-root': 'type: sits at the frontmatter root instead of under metadata:',
      'no-type': 'no type under metadata:',
      'unknown-type': 'unknown type — expected user, feedback, project or reference',
      'index-cut': 'too long — only the first 200 lines or 25 KB are loaded; lines loaded:',
    },
    details: { 'no line in MEMORY.md': 'no line in MEMORY.md' },
    noFolder: 'No memory folder for this project.',
    noFolderHint:
      'Nothing has been written yet, or the sessions here load another project’s memory and none of them says which.',
    folder: 'memory folder',
    summary: (files: number, tokens: number) => `${files} files, ≈${tokens} tokens in total`,
    indexCost: (tokens: number, lines: number, each: number) =>
      `MEMORY.md is ≈${tokens} of those tokens, loaded on every session: ${lines} entries, about ${each} tokens each.`,
    indexGauge: (lines: number, kb: string) =>
      `Load cap: ${lines}/200 lines, ${kb}/25 KB — whichever runs out first.`,
    indexCut: (loaded: number, total: number) =>
      `Cut short: a session gets the first ${loaded} of ${total} lines. The rest is below, never loaded.`,
    indexCutPart: (lines: number) => `not loaded — ${lines} lines past the cap`,
    sharedBefore: 'Shared: these sessions read the memory belonging to ',
    sharedAfter: ', not a folder of their own.',
    indexExplain:
      'MEMORY.md is loaded at the start of every session, up to its first 200 lines or 25 KB — its size is a fixed cost on each one, and anything past the cap is never seen. The individual files are only pulled in when they look relevant.',
    chips: { all: 'All', fix: 'To fix', untyped: 'untyped' },
    chipsAria: 'Which memories to show',
    indexBadge: 'index',
    indexAbout: (entries: number) =>
      `${entries} ${entries === 1 ? 'entry' : 'entries'}, loaded at the start of every session`,
    nothing: 'No memory of this type.',
  },

  instructions: {
    loading: 'the instruction files on disk',
    kinds: {
      user: 'you, everywhere',
      'user-rule': 'your rule',
      managed: 'organisation',
      ancestor: 'folder above',
      project: 'this repository',
      local: 'you, this repository',
      agents: 'AGENTS.md',
      rule: 'rule',
      nested: 'subdirectory',
      import: '@import',
      'memory-index': 'auto-memory',
    },
    statuses: {
      start: 'loads at start',
      'on-demand': 'loads on demand',
      empty: 'empty',
      absent: 'not on disk',
      skipped: 'kept out',
    },
    tok: 'tok',
    seenIn: (seen: number, recorded: number) => `seen in ${seen}/${recorded}`,
    neverSeen: 'never seen',
    howToRead: 'how to read this',
    howToReadText:
      'The session pages show what was actually injected, read back from the transcript. This is the other half: everything on disk that can be injected here, and whether any session carried it. A file that exists but is never seen is a different problem from one that is missing.',
    recorded: (recorded: number, sessions: number) =>
      `${recorded} of this project’s ${sessions} transcripts recorded an instruction stack — a short SDK run, or a session from a CLI old enough not to have written them, carries none. The counts on the right are out of those ${recorded}.`,
    cwdGone:
      'The working directory is gone from disk, so only the machine-wide files could be checked.',
    loadedEvery: 'loaded with every session',
    nestedEyebrow: (found: number, loaded: number) =>
      `loaded on demand — ${found} found, ${loaded} ever loaded`,
    nestedSummary:
      'Subdirectory CLAUDE.md and AGENTS.md files, and rules with paths: — each pulled in the first time Claude touches a file it covers, never all at once.',
    skippedEyebrow: 'on disk, but kept out',
    agentsMode: (mode: string) =>
      `"Project instructions" setting: ${mode}. ${
        mode === 'claude-md-or-agents-md'
          ? 'AGENTS.md is read only where no CLAUDE.md is in reach.'
          : mode === 'claude-md-and-agents-md'
            ? 'AGENTS.md is read alongside CLAUDE.md.'
            : mode === 'claude-md'
              ? 'AGENTS.md is never read.'
              : 'Only your organisation’s files are loaded.'
      }`,
    nestedTotal: (tokens: number) => `≈${tokens} tok in total`,
    truncated: 'The walk stopped at its file cap — there may be more further down.',
    // What the server says about a file, keyed by the English it sends.
    labels: {
      'managed settings': 'managed settings',
      'managed CLAUDE.md': 'managed CLAUDE.md',
      'auto-memory index (MEMORY.md)': 'auto-memory index (MEMORY.md)',
    } as Record<string, string>,
    notes: {
      'exists but is empty, so nothing is injected from it':
        'exists but is empty, so nothing is injected from it',
      'your own instructions for every project would go here':
        'your own instructions for every project would go here',
      'pushed by your organisation — read it to see what it enforces':
        'pushed by your organisation — read it to see what it enforces',
      'nothing pushed by an organisation on this machine':
        'nothing pushed by an organisation on this machine',
      'your organisation’s instructions, loaded first and never excludable':
        'your organisation’s instructions, loaded first and never excludable',
      'your organisation’s instructions, set in its pushed settings':
        'your organisation’s instructions, set in its pushed settings',
      'kept out: the "Project instructions" setting loads managed files only':
        'kept out: the "Project instructions" setting loads managed files only',
      'kept out by claudeMdExcludes': 'kept out by claudeMdExcludes',
      'over 40,000 characters: on a 200K window Claude is only given its start':
        'over 40,000 characters: on a 200K window Claude is only given its start',
      'loaded when Claude reads or edits a file matching its paths':
        'loaded when Claude reads or edits a file matching its paths',
      'your rule, for every project': 'your rule, for every project',
      'a rule of this repository, loaded with every session':
        'a rule of this repository, loaded with every session',
      'its first 200 lines or 25 KB load on every session; the memories themselves as needed':
        'its first 200 lines or 25 KB load on every session; the memories themselves as needed',
      'read alongside CLAUDE.md, as the "Project instructions" setting asks':
        'read alongside CLAUDE.md, as the "Project instructions" setting asks',
      'read because no CLAUDE.md is in reach': 'read because no CLAUDE.md is in reach',
      'not read: a CLAUDE.md is in reach, and AGENTS.md only stands in for a missing one':
        'not read: a CLAUDE.md is in reach, and AGENTS.md only stands in for a missing one',
      'not read: the "Project instructions" setting leaves AGENTS.md out':
        'not read: the "Project instructions" setting leaves AGENTS.md out',
      'from a folder above this project': 'from a folder above this project',
      'the repository’s own instructions': 'the repository’s own instructions',
      'yours, not committed': 'yours, not committed',
      'not read: a CLAUDE.md sits beside it': 'not read: a CLAUDE.md sits beside it',
      'pulled in by an @import': 'pulled in by an @import',
      'pulled in by an @import, inside an import': 'pulled in by an @import, inside an import',
    } as Record<string, string>,
  },

  fix: {
    button: 'Fix these',
    title: 'Fix the memory with Claude Code',
    intro:
      'This page writes nothing. The fix is a prompt: paste it into Claude Code opened in this project and it will edit the memory files for you — you review the changes as you would any other.',
    how: 'what each problem means',
    kinds: {
      'broken-link':
        'A [[link]] names a memory that does not exist under that exact slug — most often the same name with dashes for underscores. Point it at the right existing slug, or remove it.',
      orphan:
        'A file has no line in MEMORY.md, so it is only ever recalled by luck. Add one line to the index.',
      'dead-index':
        'A line in MEMORY.md points at a file that is gone. Remove the line, or point it at the renamed file.',
      'index-cut':
        'MEMORY.md is over its load cap — 200 lines or 25 KB — so the lines past it never reach a session. Tighten the hooks or merge entries until it fits.',
      'no-frontmatter':
        'A file opens with no `---` block, so it has no name to be linked by, no description to be recalled by and no type. Add one.',
      'no-name':
        'No `name:`, so no [[link]] can reach the file. Add one matching the filename without its extension.',
      'name-not-slug':
        'The `name:` is a sentence rather than a slug. A link is written `[[the-name]]`, so a name with spaces can never be linked to; move the sentence into `description:` if that is where it belongs.',
      'name-off-filename':
        'The `name:` and the filename disagree, usually dashes against underscores. Recall matches the name exactly, so this is what breaks links written from the filename. Settle on one spelling.',
      'no-description':
        'No `description:`, so nothing describes the file when relevance is being judged at recall time. Add a one-line summary.',
      'type-at-root':
        'The `type:` sits at the frontmatter root instead of under `metadata:`, where it is read as no type at all. Nest it.',
      'no-type': 'No type under `metadata:`. Add `metadata:` with a `type:` under it.',
      'unknown-type':
        'The type is not one of the four the instructions ask for. Use user, feedback, project or reference.',
    },
    steps: 'Open a terminal in the project, start Claude Code, paste the prompt:',
    promptLabel: 'the prompt',
    copy: 'Copy the prompt',
    copied: 'Copied',
    close: 'Close',
    prompt: (p: FixContext) => {
      const lines = [
        'Fix the auto-memory of this project. The memory folder is:',
        p.root,
        '',
        'How this folder works: every memory is one Markdown file with YAML frontmatter (name, description, metadata.type). A [[link]] in a body points at another memory’s `name:` slug, exactly — dashes and underscores are not interchangeable. MEMORY.md is the index: one line per memory, of the form `- [Title](file.md) — hook`, and nothing else.',
        '',
        `A check found ${p.broken.length + p.orphans.length + p.dead.length + p.shape.length} problems, listed below. Fix each one. Do not invent facts: never write a new memory whose content you do not know, and do not change the meaning of an existing one.`,
      ]
      if (p.broken.length) {
        lines.push('', '## Broken links')
        for (const item of p.broken)
          lines.push(
            item.candidates.length
              ? `- In \`${item.file}\`: [[${item.link}]] — probably meant \`${item.candidates.join('` or `')}\`. Point the link at that exact slug.`
              : `- In \`${item.file}\`: [[${item.link}]] — no existing memory is close. Remove the link, or point it at the right existing slug if you know it.`,
          )
      }
      if (p.orphans.length) {
        lines.push('', '## Files missing from MEMORY.md')
        for (const item of p.orphans)
          lines.push(
            `- \`${item.file}\`${item.name ? ` (name: ${item.name}` : ''}${item.description ? `${item.name ? ' — ' : ' ('}${item.description}` : ''}${item.name || item.description ? ')' : ''}: add one line to MEMORY.md, \`- [Title](${item.file}) — hook\`, with a title and hook drawn from the file.`,
          )
      }
      if (p.shape.length) {
        lines.push('', '## Frontmatter that does not hold up')
        const say: Record<string, (one: (typeof p.shape)[number]) => string> = {
          'no-frontmatter': (one) =>
            `- \`${one.file}\`: no \`---\` block at all. Add one with \`name:\` (the filename without its extension), a one-line \`description:\`, and \`metadata:\` holding a \`type:\`.`,
          'no-name': (one) =>
            `- \`${one.file}\`: no \`name:\`. Add \`name: ${one.file.replace(/\.md$/, '')}\`.`,
          'name-not-slug': (one) =>
            `- \`${one.file}\`: \`name:\` is a sentence — ${JSON.stringify(one.detail)}. Replace it with \`${one.file.replace(/\.md$/, '')}\`, and keep the sentence as the \`description:\` if the file has none.`,
          'name-off-filename': (one) =>
            `- \`${one.file}\`: \`name: ${one.detail}\` does not match the filename. Settle on the filename's spelling and update any \`[[link]]\` to it.`,
          'no-description': (one) =>
            `- \`${one.file}\`: no \`description:\`. Write a one-line summary from what the file says — do not invent anything it does not.`,
          'type-at-root': (one) =>
            `- \`${one.file}\`: \`type: ${one.detail}\` is at the frontmatter root. Move it under \`metadata:\`.`,
          'no-type': (one) =>
            `- \`${one.file}\`: no type. Add \`metadata:\` with a \`type:\` under it, chosen from user, feedback, project or reference by what the file holds.`,
          'unknown-type': (one) =>
            `- \`${one.file}\`: type ${JSON.stringify(one.detail)} is not one of user, feedback, project or reference. Pick the closest by what the file holds.`,
          'index-cut': (one) =>
            `- \`${one.file}\`: only ${one.detail} lines are loaded — Claude Code reads the first 200 lines or 25 KB and drops the rest. Shorten it to fit under both: one short line per memory, hooks trimmed, duplicates merged. Do not delete any memory file.`,
        }
        for (const one of p.shape)
          lines.push(say[one.kind]?.(one) ?? `- \`${one.file}\`: ${one.kind}`)
      }
      if (p.dead.length) {
        lines.push('', '## Index lines pointing at missing files')
        for (const target of p.dead)
          lines.push(
            `- \`${target}\`: remove the line from MEMORY.md, unless the file was renamed — then point the line at the new name.`,
          )
      }
      lines.push(
        '',
        'When done, list what changed, file by file. Touch nothing else in the folder.',
      )
      return lines.join('\n')
    },
  },

  session: {
    loading: 'the session',
    statStack: 'tokens in the prompt stack',
    statRuntime: 'pulled in while working',
    statLayers: 'distinct layers',
    statMessages: 'prompts / replies',
    lowerBound:
      'Weighed, not measured: the transcript records these layers, tool schemas included, but not the wrapping Claude Code puts around each of them, and the counts are characters over four. They rank the layers against each other; the measure above is what the window really held. Some of the stack arrives mid-session — a nested CLAUDE.md loads the first time Claude touches a file under it.',
    scope: 'Which layers to count',
    scopes: { current: 'In context now', whole: 'Whole session' },
    compacted: (count: number) =>
      `Compacted ${count === 1 ? 'once' : `${count} times`}: the conversation was replaced by a summary and the whole stack injected again. The curve above shows each one.`,
    memoryFrom: 'Memory read from ',
    worktreeShared: ' — a worktree, so that folder is shared with its checkout.',
    sessionId: (id: string) => `session ${id}`,
    allSessions: '← all sessions in this project',
    stackTitle: 'The injected stack',
    badges: {
      coordinator: 'started by a coordinator',
      scheduled: 'scheduled task',
      subagents: (count: number) => (count === 1 ? '1 sub-agent' : `${count} sub-agents`),
      subagentsHint:
        'Each ran a context window of its own. Only its final report came back to this session, so none of it is in the figures here.',
      entrypoints: {
        cli: 'terminal',
        'claude-desktop': 'desktop app',
        'claude-vscode': 'VS Code',
        headless: 'no interface',
      } as Record<string, string>,
    },
    window: {
      title: 'The window, as the API measured it',
      hint: 'Every reply comes back with the tokens its request was sent: fresh input, plus what was written to and read from the cache. That is the whole window at that moment, counted by the API and not weighed here. Sub-agents and advisor calls fill windows of their own and are left out.',
      none: 'No reply in this transcript carries its usage, so nothing here is measured. The stack below is weighed in characters.',
      now: 'in the window at the last request',
      cached: (percent: number) => `${percent}% of it read back from the cache`,
      peak: 'at its fullest',
      start: 'at the first request',
      startHint: 'The whole stack and the first prompt, before anything was said back.',
      requests: 'requests',
      output: 'written in reply',
      compactions: (count: number) => (count === 1 ? 'compaction' : 'compactions'),
      models: 'Served by',
      chart: (requests: number, now: string, peak: string) =>
        `The context window over ${requests} requests: ${now} tokens at the last one, ${peak} at its fullest.`,
      chartHelp: 'Left and right arrows walk the requests.',
      request: (n: number) => `request ${n}`,
      tokens: 'tokens',
      afterCompaction: 'first request after a compaction',
      axis: (requests: number) =>
        requests === 1 ? 'one request' : `${requests} requests, in the order they were sent`,
      compaction: 'compaction',
      table: 'The compactions, one by one',
      cols: { when: 'When', trigger: 'Why', before: 'Last request before', after: 'First after' },
      triggers: { auto: 'the window was full', manual: 'asked for by hand' } as Record<
        string,
        string
      >,
      stopped: 'none since',
    },
    holds: {
      title: 'What it holds now',
      hint: 'From top to bottom, in the order the model reads it. Each part is weighed in characters over four. Only the total is measured, so the parts rank against each other and do not add up to it.',
      parts: {
        stack: 'The injected stack',
        summary: 'Compaction summary',
        prompts: 'What was typed',
        replies: 'Claude’s replies',
        calls: 'Tool calls',
        results: 'Tool results',
      },
      partHints: {
        stack: 'System prompt, tools, instructions, memory: detailed layer by layer below.',
        summary: 'What stands in for everything said before the last compaction.',
        prompts: 'Prompts, and the notices the client sends as user turns.',
        replies: 'The text Claude wrote, and its thinking where the transcript keeps it.',
        calls: 'What Claude sent to its tools: a command, a file to write, a search.',
        results: 'What the tools sent back. On a long session, most of the window.',
      },
      stackMeasured: (tokens: string) =>
        `For scale: the API measured ${tokens} at the first request, when the window held this stack and the first prompt.`,
      compactedSince: 'Compacted since the last request: nothing has measured this window yet.',
      unweighed: 'Not weighed',
      unweighedHint: (sealed: number, images: number) =>
        [
          'What the measure holds beyond the parts above:',
          sealed > 0
            ? ` ${sealed} thinking ${sealed === 1 ? 'block' : 'blocks'} the transcript keeps sealed,`
            : '',
          images > 0 ? ` ${images} ${images === 1 ? 'image' : 'images'},` : '',
          ' and the slack of the weighing itself: characters over four runs low on tool schemas and on anything that is not plain English.',
        ].join(''),
      measured: (tokens: string) => `${tokens} tokens measured at the last request`,
      times: (count: number) => `×${count}`,
      heaviest: 'The heaviest tool results',
      heaviestHint:
        'Still in the window, and re-read on every request until a compaction clears them.',
      byTool: 'By tool',
      single: 'One by one',
    },
    search: {
      label: 'Search the loaded text',
      placeholder: 'Search the loaded text…',
      found: (blocks: number, layers: number) =>
        `${blocks} ${blocks === 1 ? 'block' : 'blocks'} in ${layers} ${layers === 1 ? 'layer' : 'layers'}`,
      none: 'Nothing this session loaded contains that.',
      hits: (count: number) => `×${count}`,
      clear: 'Clear',
    },
    blocksIn: (count: number) => (count === 1 ? '1 tool' : `${count} tools`),
    diff: {
      title: 'Compared with the previous session',
      hint: 'The injected stack only: what the work pulled in differs between any two sessions.',
      loading: 'Reading the previous session…',
      same: 'The same injected stack as the previous session of this project.',
      first: 'This is the oldest session of this project: nothing to compare it with.',
      previous: 'the previous session',
      added: 'added',
      removed: 'removed',
      resized: 'changed',
      total: (delta: string) => `${delta} tokens on the stack`,
    },
    // Layer labels, keyed by the record type the server reports.
    layers: {
      prompt_snapshot: 'System prompt',
      output_style_instructions: 'Output style',
      instructions: 'CLAUDE.md & memory index',
      project_context: 'Project',
      nested_memory: 'Nested CLAUDE.md',
      hook_additional_context: 'Hook-injected context',
      tool_schemas: 'Tool schemas',
      mcp_tool_schemas: 'MCP tool schemas',
      deferred_tools_delta: 'Deferred tool names',
      deferred_tools_record: 'Tools loaded on demand',
      skill_listing: 'Skills',
      mcp_instructions_delta: 'MCP server instructions',
      agent_listing_delta: 'Sub-agents',
      command_permissions: 'Command permissions',
      advisor_tool: 'Advisor tool',
      session_context: 'Session context',
      environment: 'Environment',
      model: 'Model',
      output_style: 'Output style reminder',
      auto_mode: 'Auto mode',
      language: 'Language',
      date: 'Date',
      total_tokens_reminder: 'Token budget reminder',
      budget_usd: 'Spending budget',
      silent_turn_reminder: 'Silent-turn reminder',
      batching_reminder_sent: 'Batching reminder',
      remote_session_change: 'Commit & PR attribution',
      credential_org: 'Organisation',
      thinking_stripped: 'Thinking stripped',
      critical_system_reminder: 'Critical reminder',
      file: 'Files read',
      edited_text_file: 'Files edited',
      directory: 'Directory listings',
      read_truncation_notice: 'Truncated reads',
      invoked_skills: 'Invoked skills',
      todo_reminder: 'Todo reminder',
      task_reminder: 'Task reminder',
      task_status: 'Background task status',
      queued_command: 'Queued prompts',
      compact_file_reference: 'Compacted tool results',
      plan_mode: 'Plan mode',
      plan_mode_exit: 'Plan mode exit',
      plan_file_reference: 'Plan file',
      compact_summary: 'Compaction summary',
    } as Record<string, string>,
  },
}

export type Strings = typeof en
