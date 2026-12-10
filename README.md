# opc-compact

Two OpenCode plugins around context compaction:

- **compact** — gives the model a `compact` tool: it can admit a compaction itself,
  whenever its judgment says it is worthwhile (there is no usage threshold). Applies at
  the next safe step boundary; same machinery as the user's `/compact`, and repeated
  requests while one is pending merge into it.
- **usage** — injects a synthetic context-usage marker at every 10% band of the context
  window, starting at 20%, so the model has the ladder its compact-tool judgment acts on.
  Markers never wake an idle session and reset after each compaction.

## Install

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

Auto compaction is OpenCode's own feature (default fires near ~85% usage); these plugins
only add the model-callable tool and the usage ladder.

## License

MIT
