// opc-compact — package entrypoint for directory and configured loads.
//
// OpenCode's loader registers exactly one plugin per server entrypoint (the
// default export must be a single { id, setup } definition), so this runs all
// three components' setups from one definition. Per-file loads through
// .opencode/plugins/*.ts stay independent; this file sits outside the
// directory scan to avoid double registration.
import compact from "./.opencode/plugins/compact.ts";
import summaryQuality from "./.opencode/plugins/summary-quality.ts";
import usage from "./.opencode/plugins/usage.ts";

export default {
	id: "opc-compact",
	async setup(ctx) {
		const cleanups = await Promise.all([
			compact.setup(ctx),
			summaryQuality.setup(ctx),
			usage.setup(ctx),
		]);
		return () => {
			for (const cleanup of cleanups) cleanup?.();
		};
	},
};
