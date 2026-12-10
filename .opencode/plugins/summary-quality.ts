// opc-compact — summary-quality hook.
//
// Evidence: the summary WRITER is the biggest controllable compaction lever
// (Compact-Bench: 5–64% of validated continuations damaged depending on the
// backing model; with the summarizer fixed, the prompt alone moved repair
// continuations 16/22 → 19/22 — opencode's own prompt was the 16; CompactionRL:
// +6.5 pts from the summarizer swap; governance-decay: constraint survival is
// summarizer-dependent; the OpenCode-run study: the first summary already drops
// ~1/3 of rule-type content and real sessions drop how-to-work / what-NOT-to-do
// instructions ~6× more than build specs; AutoCompact: summaries must be
// self-consistent — recorded state must constrain the stated next action).
//
// This hook appends priority requirements to the compaction summary prompt;
// OpenCode appends its own instructions after hooks run
// (SessionCompaction extends SessionContext, which exposes mutable `system`).
//
// Kill switch: per-file installs, remove this file's symlink; as one package,
// remove this component's import in index.ts.
// Load rule: must keep the .ts name (directory scan skips .mjs).

const REQUIREMENTS = [
	"Summary requirements, in priority order:",
	"(1) verbatim constraints, rules, and how-to-work directives, including what must NOT be done — these are the first thing compaction loses;",
	"(2) exact paths, commands, error messages, and workspace state;",
	"(3) established findings and mistakes already made;",
	"(4) remaining actions.",
	"The stated next action must be consistent with the recorded state: never propose finishing while a recorded blocker is unresolved.",
	"State explicitly what was removed from the conversation and what must be re-verified before being trusted.",
].join(" ");

export default {
	id: "opc-compact-summary-quality",
	async setup(ctx) {
		await ctx.session.hook("compaction", (event) => {
			event.system.push({ type: "text", text: REQUIREMENTS });
		});
	},
};
