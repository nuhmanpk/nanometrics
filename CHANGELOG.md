# Change Log

All notable changes to the "nanometrics" extension will be documented in this file.

Check [Keep a Changelog](http://keepachangelog.com/) for recommendations on how to structure this file.

## [0.9.0]

- **Background tasks** in the Claude tab: commands Claude runs in the background (or that time out into it), Monitor watches and async agents, each with how long it has run, its latest output line, a button to open its output file, and Done / Failed / Killed / Stopped once Claude Code's completion notice arrives
- **Async agents** now stay *working* until they actually finish, instead of looking done after 20 quiet seconds
- **Currently happening** says much more: the chat title, what you asked, the plan step in progress (*2/3 Tracking background tasks*), Claude's latest message, time spent on this ask, steps, files changed and tasks in the background. Commands show Claude's own description (*Rerun review generation reusing existing clips*) instead of *Running a command*, repeated moves fold into one line with a count, and waiting says whether Claude is done or needs your approval
- **Drag to rearrange** on every tab: System and Project cards now have the ⋮⋮ handle too; each tab remembers its own order
- **Model prices**: Claude Fable 5.2 is now $8 / $40 (cached $0.20); Claude Mythos 5.2 added; Opus 5, Opus 4.8 / 4.7 and Sonnet 4.6 priced explicitly
- **Dependencies**: systeminformation 5.33.31; typescript-eslint 8.74, @vscode/test-cli 0.0.15; `npm audit fix` clears the critical cross-spawn advisory (dev tooling only, nothing shipped was affected)

## [0.8.0]

- **Intro video** in the README: a 40-second tour of what Nano Metrics does
- **Claude** tab
  - **Currently happening**: a new section at the top that says what Claude is doing in plain words (*Claude is writing code*, *searching the web*, *running tests*, *deploying*…), with the last few moves under it
  - **Drag to rearrange**: every block of the Claude tab has a ⋮⋮ handle; drop it anywhere and the order is remembered
  - **Ping**: a soft two-note chime when a chat finishes or starts waiting on you. Toggle it with the new bell in the top bar
  - **Project analytics**: input, output and cache tokens, thinking turns, subagent runs, models used with tokens and cost, and what caching saved
  - **Daily spend** grows with the panel width: up to 60 days instead of a fixed 7
  - **Plan usage** section removed from the Claude tab (the 5-hour limit still shows in the Explorer panel's LIM row)
- **Performance**: the network sample no longer spawns system commands every refresh (the interface and IP are looked up every 30 s), cutting the System tab's CPU cost about 3×. `npm run bench` measures each refresh path
- README screenshots are now real renders of the dashboard (`scripts/screenshots.js`)

## [0.7.0]

- **Token and cost limits**: `claudeDailyTokenLimit`, `claudeDailyBudget`, `claudeSessionCostLimit`, `claudeSessionTokenLimit`; each warns once and plays a sound (`claudeAlertSound`)
- **Removed** the "Claude finished, waiting for your reply" popups and their settings (`claudeTurnNotify`, `claudeTurnSound`)
- **Other AI helpers**: Codex CLI and Gemini CLI chats with tokens and cost
- **Model prices**: Fable 5.2, Opus 4.5/4.6, Sonnet 4.5, Haiku 3, GPT-5, GPT-4.x, o3/o4, Gemini 2.5/3 added, plus a price list in the Claude tab
- **Cost per prompt** in each chat, expensive prompts flagged
- **Plan vs API** value badge (`claudePlanPrice`)
- **Privacy**: added PRIVACY.md and a clearer privacy section: nothing is collected or sent, everything is read locally and shown on your machine
- README images are now animated SVGs

## [0.6.0]

- **Claude** tab
  - **Project totals**: estimated cost, tokens and tool calls across every chat Claude Code kept for this workspace (subagents included), with a bar splitting tool calls by kind
  - **Chats** replaces Past sessions: each chat shows its context fill, tool calls, tokens and cost, with **Resume**
  - **Claude Code load**: CPU and memory of the running `claude` processes drawn over total system usage, plus tokens per minute
  - Session cards lead with tokens, estimated cost and burn rate, then context, then tool calls, files and lines
  - **Plan usage** is hidden when Claude Code's cached limits carry no information (every window already reset)
  - The Working / Waiting stats only show while a session is live
- **Charts**
  - Hover any chart for exact values, with a crosshair: CPU, memory, network, project CPU, tokens, activity, context, the 7-day bars and the Explorer rows
  - **Tokens · last hour** splits new tokens from cache reads and draws the running cost on top, with a time axis
  - **Context over time** per session, with the warning line at 80% and markers where the chat was compacted
  - **Activity** zooms to the session's length instead of always spanning 30 minutes
  - **Last 7 days** shows the change against the previous seven days
- **Agents** section above Sessions while subagents run: each active agent, its tool and what it is doing, and how long it has run
- Fixed monospace text falling back to a serif font when the editor font isn't available to the webview
- **Checkpoints**: each recent prompt that changed files is listed in the session card; **Undo** puts those files back the way they were before it (new files go to the trash), after a confirmation listing every file. Uses the file contents Claude Code records with each Edit and Write; shell-command edits can't be undone
- **Stuck-loop detector**: a red **Looks stuck** banner, and one warning, when the same call fails again and again or a file is edited over and over while errors continue (`nanometrics.claudeLoopWarning`)
- **Your-turn ping**: a notification when Claude finishes or stops for an approval, by default only while VS Code isn't focused (`nanometrics.claudeTurnNotify`), with an optional sound (`nanometrics.claudeTurnSound`)
- **Alerts**
  - A notification when a new Claude Code chat starts in the workspace, at most once per window (`nanometrics.notifyClaudeSession`, or **Don't show again**)
  - A warning once per chat when its context passes `nanometrics.claudeContextWarning` (default 80%)
  - A warning once a day when today's estimated spend passes `nanometrics.claudeDailyBudget` (off by default); the Explorer **CC** value turns red while over budget
- **Project** tab: the Claude summary is now a small card with status, all-time cost, tokens, tool calls, today's cost and context; click it to open the Claude tab
- Opening Nano Metrics from the activity bar lands on the Project tab
- **System** tab
  - **Top apps**: the heaviest apps right now, with helper processes folded together, sortable by CPU or memory
  - Load average next to the core count, a shorter memory readout, storage and hardware in one card
  - Stopped services fold into one line instead of a chip each
- Explorer view: graphs for the **LIM** and **CC** rows
- GitHub and Sponsor links at the bottom of the dashboard
- Fixed the tab bar not staying pinned when scrolling
- Marketplace listing: clearer name and description, **AI** category, search keywords, sponsor, issues and homepage links

## [0.5.0]

- New **Claude** tab: everything Claude Code is doing in this workspace, separate from the Project tab
  - **Plan usage**: your 5-hour and weekly Claude plan limits as bars with their reset times, plus a **/usage** button that opens Claude Code with `/usage` filled in to refresh them. The numbers are the ones Claude Code caches for `/usage` in `~/.claude.json`, so there is nothing to set up and no network request. Hidden when Claude Code hasn't cached any limits
  - Overview of working sessions, sessions **waiting on you**, today's estimated cost, a **Tokens · last hour** graph and a **Last 7 days** spend chart
  - Session status: **Working**, **Your turn** (Claude finished and waits for a prompt), **Waiting on &lt;tool&gt;** (a permission prompt or a long run) or Idle; the tab shows a dot while a session is working or waiting
  - **Context** meter for the latest request, sized to that request's model (1M for Claude Fable, Mythos, Opus 4.6+, Sonnet 4.6+ and Haiku 5.5; 200k for older models), session length, **burn rate** ($/hr), lines added / removed and failed tool calls
  - **Activity** chart of tool calls per minute over the last 30 minutes, coloured by kind (explore, edit, run, web, agents)
  - **Models** (tokens and cost per model, cache hit rate and what caching saved), **Research** (web searches and fetched pages, click to open), **Hot files** (click to open) and **Errors** (failed tool calls with their message)
  - **Past sessions** from the last week with tokens and cost; **Resume** runs `claude --resume <id>` in a new terminal
  - The last prompt you sent, and tool names coloured by kind in recent activity
- The Project tab shows a one-line Claude summary that opens the Claude tab
- The Explorer view gets a **CC** row with what Claude is doing right now and the session cost, and a **LIM** row for the 5-hour limit
- Token counts show billions (e.g. `1.3B`); the cost tooltip explains it is what the usage would be billed through the Anthropic API
- README: new **Privacy and open source** section
- Security hardening:
  - `package.json` scripts whose names contain shell characters are no longer offered as one-click buttons, so a cloned repo can't smuggle a command into the terminal
  - Stopping a process only works for processes the dashboard lists (and never pid 0, 1 or negative pids)
  - Tool names such as `constructor` and a `__proto__` key in `nanometrics.claudePricing` can no longer reach object prototypes
  - The webview script nonce now comes from a cryptographic random source

## [0.4.0]

- **Claude Code** now tracks subagents: transcripts under `<session>/subagents/` (including workflow agents) are read alongside the main session
  - New **Agents** list per session: name, running / done, tool calls, tokens and cost for each agent
  - Session tokens, cost, tool calls, edited files and recent activity include subagent work (previously only the parent session was counted)
  - A session stays **working** while any of its agents is running, even when the parent is quietly waiting

## [0.3.1]

- Fixed Claude Code cost estimates: prices now follow the current Anthropic list prices per model (Claude Opus 5.5 $4/$20, Claude Sonnet 5.5 $2/$10, Claude Haiku 5.5 $0.10/$0.50, Claude Fable 5.1 $10/$50, plus older models) instead of one price per family
  - Model specific cache read prices (e.g. $0.20 per MTok on Claude Opus 5.5) and the Claude Haiku 5.5 rate for prompts over 100k tokens
  - Claude Fable and Mythos sessions now show a cost instead of `—`
  - `nanometrics.claudePricing` accepts an optional third value for the cache read price, and overrides take priority over the built-in prices

## [0.3.0]

- **Claude Code** sessions now show total **tokens** and an **estimated cost**, read from the local session transcript (hover Tokens for the input / output / cache breakdown)
  - Prices are estimates per model family; override them with `nanometrics.claudePricing`
- New `nanometrics.statusBarStyle` setting: `compact` shortens the status bar readout to e.g. `12·45%`
- Charts adapt to light and high-contrast themes
- 16 more services: Neo4j, Cassandra, MariaDB, CouchDB, InfluxDB, ClickHouse, Memcached, etcd, Consul, ZooKeeper, Prometheus, Grafana, MinIO, HAProxy, Traefik, Ollama
- Unit tests for usage parsing, cost, transcript reading and the status bar (`npm run test:unit`)
- Fixed the ESLint config error, updated dependencies and cleared all `npm audit` findings

## [0.2.0]

- New **Claude Code** window in the Project tab: live view of what Claude Code is doing in your workspace
  - Working / idle status, current tool call and a timeline of recent actions
  - Task progress from Claude's plan (done / total, with the active step highlighted)
  - Tool call and edited-file counts per session
  - Reads local session transcripts only; nothing leaves your machine
- README: new screenshots, Explorer panel image replaces the demo GIF

## [0.1.1]

- Fixed "There is no data provider registered that can provide view data" after upgrading from 0.0.x: the dashboard now uses its own view id instead of reusing the old tree view's

## [0.1.0]

- New sidebar dashboard with CPU/memory gauges, history graphs, per-core heatmap, network, storage, battery, GPU and services
- New project monitor: workspace processes, process trees, listening ports, stop process, git branch and package.json scripts
- Compact NanoMetrics panel in the Explorer, replacing the plain tree view
- Status bar CPU/memory indicator with warning threshold
- Settings for refresh interval, status bar, warning threshold and disk; service settings now work
- Fixed GPU and network always showing N/A
- Welcome message now shows once instead of on every window

- Initial release