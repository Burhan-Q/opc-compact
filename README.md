# opc-compact

<img
  width="1280"
  height="720"
  alt="opc-compact-demo"
  src="https://github.com/user-attachments/assets/eaa3b1e9-32a8-43f1-9569-2a186206419f"
  />

One OpenCode plugin around context compaction, three components:

- **compact** — gives the model a `compact` tool: it can admit a compaction itself,
  whenever its judgment says it is worthwhile (there is no usage threshold). Applies at
  the next safe step boundary; same machinery as the user's `/compact`, and repeated
  requests while one is pending merge into it.
- **usage** — injects a synthetic context-usage marker at every 10% band of the context
  window, starting at 20%, so the model has the ladder its compact-tool judgment acts on.
  Markers never wake an idle session and reset after each compaction.
- **summary-quality** — a hook that appends priority requirements to the compaction
  summary prompt: verbatim constraints first, exact paths/commands/errors, findings
  before remaining actions, and a next action consistent with the recorded state.

## Install

- **Package load from GitHub:** `opencode plugin add github:Burhan-Q/opc-compact#main`,
  or add `"plugins": ["github:Burhan-Q/opc-compact#main"]` to `opencode.json(c)`.
  Same single-`opc-compact` plugin as the directory load, straight from the
  repository — no npm package, no build step, no dependencies. `#main` follows
  the branch and auto-updates (checked at startup and every 24 hours). A bare
  `github:Burhan-Q/opc-compact` or `#v0.1.0` tag stays on the version it installed
  until `opencode plugin update`; a full commit hash is pinned for good.
  Private repositories work through your existing git credentials.
- **Directory load — one plugin with everything:** point OpenCode at this
  repository root: add `"plugins": ["<path to this repo>"]` to `opencode.json(c)`,
  copy/symlink the repo directory into `<project>/.opencode/plugins/` or
  `~/.config/opencode/plugins/`, or symlink `index.ts` as any `name.ts` file
  into a plugins directory. Registers a single `opc-compact` plugin covering
  the compact tool, the usage markers, and the summary-quality hook. Do not
  combine this with per-file loads of the same components (double registration).
- **Per-file load — independent plugins:** copy or symlink the three `.ts` files
  from `.opencode/plugins/` into `<project>/.opencode/plugins/` (project-scoped)
  or `~/.config/opencode/plugins/` (global). Keep the `.ts` names — the directory
  scan skips `.mjs` files silently. Each file is its own plugin: `opc-compact`
  (tool), `opc-compact-usage` (markers), `opc-compact-summary-quality` (hook).
  Full capability needs all three. Check installed plugins with
  `opencode api get /api/plugin`.

Auto compaction is OpenCode's own feature (default fires near ~85% usage); this plugin
only adds the model-callable tool, the usage ladder, and the summary-quality requirements.

## License

MIT
