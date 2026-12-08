// opc-compact — context-usage markers + post-compaction re-orientation.
//
// The compact tool is deliberately judgment-gated (no usage threshold), so the
// model needs the ladder to act on: this plugin subscribes to the durable
// `session.step.ended` event (it carries the step's TokenUsage) and injects a
// synthetic marker at every 10% context band starting at 20%. Each marker is
// an enumerated rubric probe (SelfCompact's conditions: closed unit, 3–5
// citable facts, progress since the last marker, stuck repeating attempts) —
// specific enumerated checklists beat generic self-checks (p=0.0325).
//
// When a compaction ends (`session.compaction.ended`), the band ladder resets
// and ONE re-orientation marker is injected: re-derive obligations from the
// summary, re-read before editing, treat removed reasoning/tool output as
// unverified until checked, don't re-run recorded searches (transparent-
// compact's re-orient block; AutoCompact's continuation corrections).
//
// Design decisions, verified 2026-12-04 against OpenCode 2.2.5:
// - Appending a message is cache-friendly; mutating system instructions is not.
// - `resume: false` admits the marker without waking an idle session — it
//   delivers on the session's next run instead of billing a read-only turn.
// - Band state resets on compaction end; upward-crossing-only avoids
//   duplicate markers from per-step usage variance; re-orientation is deduped
//   on the durable event id.
// - Percent uses the TUI footer token formula (input + output + reasoning +
//   cache.read + cache.write) over the compaction window: limit.input capped
//   at limit.context, whichever exists if only one — the same base auto
//   compaction triggers against, so the ladder matches that threshold.
//
// Load rule: must keep the .ts name (the plugin directory scan silently skips
// .mjs files — opc-monty lesson).

const REORIENT =
	"Compaction completed. Before continuing: re-derive your active obligations from the " +
	"summary; re-read files before editing them; treat anything you know only from removed " +
	"reasoning or tool output as unverified until checked; do not re-run searches whose " +
	"results are recorded.";

export default {
	id: "opc-compact-usage",
	async setup(ctx) {
		const bands = new Map();
		const oriented = new Map();
		const controller = new AbortController();
		const inject = async (sessionID, description, text) => {
			try {
				await ctx.session.synthetic({ sessionID, resume: false, description, text });
			} catch (error) {
				console.error("opc-compact-usage", error);
			}
		};
		void (async () => {
			for await (const event of ctx.event.subscribe({
				types: ["session.step.ended", "session.compaction.ended"],
				signal: controller.signal,
			})) {
				if (event.type === "session.compaction.ended") {
					bands.delete(event.data.sessionID);
					if (oriented.get(event.data.sessionID) !== event.id) {
						oriented.set(event.data.sessionID, event.id);
						await inject(
							event.data.sessionID,
							"post-compaction re-orientation",
							REORIENT,
						);
					}
					continue;
				}
				try {
					const session = await ctx.session.get({ sessionID: event.data.sessionID });
					if (session.location?.directory !== ctx.location.directory) continue;
					if (!session.model) continue;
					const model = (await ctx.model.list()).find(
						(m) => m.providerID === session.model.providerID && m.id === session.model.id,
					);
					// Compaction window: limit.input capped at limit.context (whichever
					// exists if only one is set) — the base auto compaction triggers against.
					const { input, context } = model?.limit ?? {};
					const window =
						input != null && context != null
							? Math.min(input, context)
							: (input ?? context);
					if (!window) continue;
					const t = event.data.tokens;
					const used = t.input + t.output + t.reasoning + t.cache.read + t.cache.write;
					if (used <= 0) continue;
					const percent = Math.round((used / window) * 100);
					const band = Math.floor(percent / 10) * 10;
					const last = bands.get(event.data.sessionID) ?? 0;
					if (band < 20 || band <= last) continue;
					bands.set(event.data.sessionID, band);
					await inject(
						event.data.sessionID,
						"context-usage marker",
						`Context usage: ~${percent}% (${used} of ${window} tokens). Check: (1) is the current ` +
							"sub-task a closed unit? (2) could its outcome so far be kept as 3-5 citable facts? " +
							"(3) has there been real progress since the last marker? (4) are you stuck repeating " +
							"failed attempts? If 1-2 hold, or 4 does, and nothing still-needed lives only in this " +
							"context, calling compact now is safe and worthwhile - otherwise ignore this marker.",
					);
				} catch (error) {
					console.error("opc-compact-usage", error);
				}
			}
		})();
		return () => controller.abort();
	},
};
