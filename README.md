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

Copy or symlink the plugin files, keeping the `.ts` name — the directory scan skips
`.mjs` files silently:

- project-scoped: `<project>/.opencode/plugins/`
- global (all projects): `~/.config/opencode/plugins/`

Auto compaction is OpenCode's own feature (default fires near ~85% usage); these plugins
only add the model-callable tool and the usage ladder.

## License

MIT
