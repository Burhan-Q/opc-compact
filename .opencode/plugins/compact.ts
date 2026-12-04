// opc-compact — OpenCode plugin that gives the model a `compact` tool.
//
// The model can free context room itself: the tool admits a compaction for
// the session and replies with the admitted inbox item id. OpenCode applies
// it at the next safe step boundary; older conversation is replaced by a
// summary while the last keep.tokens window stays verbatim, running
// background jobs/subagents are snapshotted into the compaction metadata,
// and pending requests merge. Equivalent to the user's /compact command.
//
// The cheapest moment is right after launching work that will outlive the
// prompt cache TTL: the summary request then reuses the still-warm cache.
// The description carries fire conditions, suppress conditions (a poorly
// timed or written compaction damages more continuations than it helps —
// 40.4% of summarizations degrade outcomes; 5–64% of validated continuations
// damaged across summarizers), and an optional `reason` field that forces an
// explicit justification, which lands in the transcript the summarizer sees.
//
// Load path rule: the plugin directory scan only admits .ts/.js files
// (.mjs is silently skipped there — opc-monty lesson), so this file stays .ts.

export default {
	id: "opc-compact",
	async setup(ctx) {
		await ctx.tool.transform((editor) => {
			editor.add({
				name: "compact",
				description: [
					"Free context room by summarizing older conversation; takes effect at the next step boundary.",
					"There is no usage threshold: compact whenever it makes work cheaper or cleaner, on your judgment —",
					"right after launching work that will run for a while (the prompt cache dies while waiting, so compacting now makes every later request cheaper);",
					"before starting a large task; after finishing a phase of work whose details upcoming work no longer needs, even at modest context usage.",
					"Most worthwhile when the conversation is much larger than a summary would be, or before work that will run or idle for a long time.",
					"Do NOT compact: mid-derivation or mid-search; when details still needed live only in this context; while unsure — a poorly timed compaction damages continuations more than it helps.",
					"The summary request reuses a warm prompt cache, so acting early is cheap. Repeated requests while one is pending merge into it.",
				].join(" "),
				input: {
					type: "object",
					properties: { reason: { type: "string" } },
					additionalProperties: false,
				},
				execute: async (input, context) => {
					const item = await ctx.session.compact({ sessionID: context.sessionID });
					const reason = typeof input?.reason === "string" ? input.reason.trim() : "";
					const admitted = `Compaction admitted (${item.id}); older history is summarized at the next step boundary.`;
					return {
						content: reason ? `${admitted} Reason recorded: ${reason}` : admitted,
					};
				},
			});
		});
	},
};
