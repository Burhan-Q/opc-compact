// opc-compact — context-usage markers.
//
// The compact tool is deliberately judgment-gated (no usage threshold), so the
// model needs the ladder to act on: this plugin subscribes to the durable
// `session.step.ended` event (it carries the step's TokenUsage) and injects a
// synthetic marker at every 10% context band starting at 20%.
//
// Design decisions, verified 2026-12-04 against OpenCode 2.2.5:
// - Appending a message is cache-friendly; mutating system instructions is not.
// - `resume: false` admits the marker without waking an idle session — it
//   delivers on the session's next run instead of billing a read-only turn.
// - Band state resets when a compaction ends, so the ladder restarts after
//   usage drops; upward-crossing-only avoids duplicate markers from
//   per-step usage variance.
// - Percent uses the TUI footer formula: input + output + reasoning +
//   cache.read + cache.write over the model's limit.context.
//
// Load rule: must keep the .ts name (the plugin directory scan silently skips
// .mjs files — opc-monty lesson).

export default {
	id: "opc-compact-usage",
	async setup(ctx) {
		const bands = new Map();
		const controller = new AbortController();
		void (async () => {
			for await (const event of ctx.event.subscribe({
				types: ["session.step.ended", "session.compaction.ended"],
				signal: controller.signal,
			})) {
				if (event.type === "session.compaction.ended") {
					bands.delete(event.data.sessionID);
					continue;
				}
				try {
					const session = await ctx.session.get({ sessionID: event.data.sessionID });
					if (session.directory && session.directory !== ctx.location.directory) continue;
					if (!session.model) continue;
					const model = (await ctx.model.list()).find(
						(m) => m.providerID === session.model.providerID && m.id === session.model.id,
					);
					const limit = model?.limit?.context;
					if (!limit) continue;
					const t = event.data.tokens;
					const used = t.input + t.output + t.reasoning + t.cache.read + t.cache.write;
					if (used <= 0) continue;
					const percent = Math.round((used / limit) * 100);
					const band = Math.floor(percent / 10) * 10;
					const last = bands.get(event.data.sessionID) ?? 0;
					if (band < 20 || band <= last) continue;
					bands.set(event.data.sessionID, band);
					await ctx.session.synthetic({
						sessionID: event.data.sessionID,
						resume: false,
						description: "context-usage marker",
						text: `Context usage: ~${percent}% (${used} of ${limit} tokens).`,
					});
				} catch (error) {
					console.error("opc-compact-usage", error);
				}
			}
		})();
		return () => controller.abort();
	},
};
