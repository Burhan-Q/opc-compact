# opencode-plugin-compact

OpenCode plugin that gives the model a `compact` tool: the model can free context
room itself by admitting a compaction — early and proactively, e.g. right after
launching work that will run for a while (the prompt cache dies while waiting, so
compacting first makes every later request cheaper), before starting a large task,
or when the conversation is long.

The tool admits the compaction and replies immediately; OpenCode writes the summary
and applies it at the next safe step boundary. Runs at the same safe points as the
user's `/compact` command, works even with `compaction.auto: false`, and repeated
requests while one is pending merge into it.

## Install

Add the package to `plugins` in `opencode.json`:

```json
{
	"plugins": ["opencode-plugin-compact"]
}
```

Or load it locally via `.opencode/plugins/` (must be a `.ts`/`.js` — the directory
scan skips `.mjs` files).

## License

MIT
