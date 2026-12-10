// opc-compact — context-usage markers + post-compaction re-orientation.
//
// The compact tool is deliberately judgment-gated (no usage threshold), so the
// model needs the ladder to act on: this plugin subscribes to the durable
// `session.step.ended` event (it carries the step's TokenUsage) and injects a
// synthetic marker at every 10% context band starting at 20%. Each marker is
// an enumerated rubric probe (SelfCompact-style: closed unit, 3–5 citable
// facts, progress since the last marker, stuck repeating attempts).
//
// When a compaction ends (`session.compaction.ended`), the ladder resets and
// ONE re-orientation marker is injected: re-derive obligations from the
// summary, re-read before editing, treat removed reasoning/tool output as
// unverified until checked, don't re-run recorded searches.
//
// Design decisions, verified 2026-12-04/09 against OpenCode 2.2.5:
// - Appending a message is cache-friendly; mutating system instructions is not.
// - `resume: false` admits the marker without waking an idle session — it
//   delivers on the session's next run instead of billing a read-only turn.
// - Dedupe is structural, not in-memory: each synthetic carries a
//   deterministic `id` (synthetic resend with the same id returns the original
//   item — documented id-reuse semantics). Global plugins load once per
//   location, so N instances all receive the same durable event; without a
//   deterministic id each instance injected its own copy (observed: 3–5
//   duplicate re-orientations per compaction). Ids also survive service
//   restarts, which reset any in-memory state.
//   - re-orientation id = the durable event id with the server's own
//     evt_→msg_ convention (SessionMessage.ID.fromEvent).
//   - marker id names the session, era, and band; era is the last compaction
//     event's id, so post-compaction re-crossings fire fresh markers. Era
//     lives in memory, so after a restart an already-compacted session can
//     re-fire one band marker per band — accepted (shortcut: rebuild era from
//     durable compaction history if this ever matters).
// - Percent uses the TUI footer token formula: input + output + reasoning +
//   cache.read + cache.write over the compaction window (limit.input capped at
//   limit.context, falling back to whichever is set) — the base auto
//   compaction triggers against that.
//
// Load rule: must keep the .ts name (the plugin directory scan silently skips
// .mjs files — opc-monty lesson).

const REORIENT =
	"Compaction completed. Before continuing: re-derive your active obligations from the " +
	"summary; re-read files before editing them; treat anything you know only from removed " +
	"reasoning or tool output as unverified until checked; do not re-run searches whose " +
	"results are recorded.";

const markerId = (sessionID, era, band) => `msg_ucpt-${sessionID}-${era}-b${band}`;

export default {
	id: "opc-compact-usage",
	async setup(ctx) {
		const bands = new Map();
		const era = new Map();
		const controller = new AbortController();
		const inject = (sessionID, id, description, text) =>
			ctx.session
				.synthetic({ sessionID, id, description, text, resume: false })
				.catch((error) => console.error("opc-compact-usage", error));
		void (async () => {
			while (!controller.signal.aborted) {
				try {
					for await (const event of ctx.event.subscribe({
						types: ["session.step.ended", "session.compaction.ended"],
						signal: controller.signal,
					})) {
						try {
							const session = await ctx.session.get({ sessionID: event.data.sessionID });
							// Scope to this location: global plugins load once per
							// location, so every instance sees every session's events.
							if (session.location?.directory !== ctx.location.directory) continue;
							if (event.type === "session.compaction.ended") {
								bands.delete(event.data.sessionID);
								era.set(event.data.sessionID, event.id);
								await inject(
									event.data.sessionID,
									event.id.replace(/^evt_/, "msg_"),
									"post-compaction re-orientation",
									REORIENT,
								);
								continue;
							}
							if (!session.model) continue;
							// Shape guard: host and HTTP adapters disagree on list vs {data}.
							const list = await ctx.model.list();
							const models = Array.isArray(list) ? list : (list?.data ?? []);
							const model = models.find(
								(m) =>
									m.providerID === session.model.providerID && m.id === session.model.id,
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
							const used =
								t.input + t.output + t.reasoning + t.cache.read + t.cache.write;
							if (used <= 0) continue;
							const percent = Math.round((used / window) * 100);
							const band = Math.floor(percent / 10) * 10;
							const last = bands.get(event.data.sessionID) ?? 0;
							if (band < 20 || band <= last) continue;
							bands.set(event.data.sessionID, band);
							await inject(
								event.data.sessionID,
								markerId(
									event.data.sessionID,
									era.get(event.data.sessionID) ?? "fresh",
									band,
								),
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
				} catch (error) {
					if (controller.signal.aborted) return;
					console.error("opc-compact-usage stream", error);
				}
				if (controller.signal.aborted) return;
				await new Promise((resolve) => setTimeout(resolve, 5000));
			}
		})();
		return () => controller.abort();
	},
};
