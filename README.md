# opc-compact

<img
  width="1280"
  height="720"
  alt="opc-compact-demo"
  src="https://github.com/user-attachments/assets/eaa3b1e9-32a8-43f1-9569-2a186206419f"
  />

## Overview

One OpenCode plugin for context compaction, three components:

- **compact** — registers a `compact` tool the model can call:
  - The model triggers a compaction itself, whenever it decides one is worthwhile (there is no usage
    threshold).
  - OpenCode applies the compaction at the next safe step boundary, through the same mechanism as
    the user's `/compact` command.
  - Repeated requests merge into a pending one.
- **usage** — injects synthetic context-usage markers:
  - One marker at every 10% of the context window, starting at 20%, so the model sees measured usage
    instead of estimating it.
  - Each marker carries a compact-or-continue checklist:
    - Is the current sub-task completed as a self-contained unit?
    - Could its outcome so far fit in 3–5 citable facts?
    - Has there been real progress since the last marker?
    - Is the model stuck repeating failed attempts?
  - After each compaction, one re-orientation marker tells the model to:
    - Re-derive its active obligations from the summary.
    - Re-read files before editing them.
    - Treat removed reasoning and tool output as unverified until checked.
    - Do not re-run searches whose results are recorded.
- **summary-quality** — a hook that appends priority requirements to the compaction summary prompt:
  - Keep constraints, rules, and how-to-work directives verbatim.
  - Record exact paths, commands, errors, and workspace state.
  - List findings and mistakes before remaining actions.
  - Keep the stated next action consistent with the recorded state.
  - State what the compaction removed and what needs re-verification.

## Install

- **Package load from GitHub:** `opencode plugin add github:Burhan-Q/opc-compact#main`, or add
  `"plugins": ["github:Burhan-Q/opc-compact#main"]` to `opencode.json(c)`. Same single-`opc-compact`
  plugin as the directory load, straight from the repository — no npm package, no build step, no
  dependencies. `#main` follows the branch and auto-updates (checked at startup and every 24 hours).
  A bare `github:Burhan-Q/opc-compact` or `#v0.1.0` tag stays on the version it installed until
  `opencode plugin update`; a full commit hash is pinned permanently.
  Private repositories work through your existing git credentials.
- **Directory load — one plugin with everything:** point OpenCode at this repository root: add
  `"plugins": ["<path to this repo>"]` to `opencode.json(c)`, copy/symlink the repo directory into
  `<project>/.opencode/plugins/` or `~/.config/opencode/plugins/`, or symlink `index.ts` as any
  `name.ts` file into a plugins directory.
  Registers a single `opc-compact` plugin covering the compact tool, the usage markers, and the
  summary-quality hook.
  Do not combine this with per-file loads of the same components (double registration).
- **Per-file load — independent plugins:** copy or symlink the three `.ts` files from
  `.opencode/plugins/` into `<project>/.opencode/plugins/` (project-scoped) or
  `~/.config/opencode/plugins/` (global).
  Keep the `.ts` names — the directory scan skips `.mjs` files silently.
  Each file is its own plugin: `opc-compact` (tool), `opc-compact-usage` (markers),
  `opc-compact-summary-quality` (hook).
  Full capability needs all three.
  Check installed plugins with `opencode api get /api/plugin`.

OpenCode ships its own auto compaction, which triggers near 85% usage by default; this plugin only
adds the model-callable tool, the usage markers, and the summary-quality requirements.

## Why this design

Most cited papers are 2026 arXiv preprints; [CaT/SWE-Compressor](https://arxiv.org/abs/2512.22087)
is peer-reviewed at ACL 2026 Findings.

- **Tool and markers, not a threshold.**
  - A `compact` tool without a checklist performs like a fixed-interval schedule, 5.4 points below
    the full system ([SelfCompact](https://arxiv.org/abs/2606.23525)).
  - Models judge their own context state poorly, so the markers supply the measured number
    ([SelfCompact](https://arxiv.org/abs/2606.23525)).
  - Proactive compaction improved results without context overflow; length-triggered compaction
    performed worse than no compaction ([AutoCompact](https://arxiv.org/abs/2610.02163)).
  - Prompting alone rarely induces proactive compaction
    ([AutoCompact](https://arxiv.org/abs/2610.02163)).
  - A specific checklist passed 10/10 tests versus 5/10 for a generic self-check
    ([arXiv:2607.17937](https://arxiv.org/abs/2607.17937)); the marker checks phrase its findings
    with [CaT](https://arxiv.org/abs/2512.22087)'s boundary signals.
  - Performance degradation correlates with repeated failures, not length
    ([arXiv:2606.29718](https://arxiv.org/abs/2606.29718)), so the checklist asks about progress and
    stuck states.
- **Suppress conditions.**
  - 40.4% of summarizations degrade the answer; suppressing badly timed ones adds 11.5 points in the
    best case ([SelfCompact](https://arxiv.org/abs/2606.23525)).
  - The tool description lists when not to compact: mid-derivation, mid-search, or when needed
    details live only in this context.
- **Summary quality.**
  - 5–64% of validated continuations break under compaction, depending on the summary writer
    ([Compact-Bench](https://arxiv.org/abs/2610.31710)).
  - Swapping only the summary writer moved SWE-Verified 49.0 → 55.5
    ([CompactionRL](https://arxiv.org/abs/2607.05378)).
  - Holding the summary writer fixed, changing only the prompt moved continuation quality 16/22 →
    19/22 ([Compact-Bench](https://arxiv.org/abs/2610.31710)).
  - Model-written summaries keep ≤16% of recurring details; mechanical extraction keeps 79.1%
    ([Compact-Bench](https://arxiv.org/abs/2610.31710)).
  - Real sessions drop how-to-work and what-not-to-do rules about 6× more than build specs
    ([arXiv:2610.31778](https://arxiv.org/abs/2610.31778)).
  - A summary that records a blocker while proposing to finish contradicts itself, so the hook
    requires the next action to match the recorded state
    ([AutoCompact](https://arxiv.org/abs/2610.02163)).
- **Re-orientation.**
  - Checkpoints that declare what they removed beat model-written summaries on commitments and
    recall, especially for small models ([transparent-compact](https://arxiv.org/abs/2610.20116)).
- **Limits.**
  - Compaction saves cost only when the conversation is about 10× the summary (roughly 150k tokens
    at OpenCode's ~15k verbatim keep), or when the prompt cache has expired; below that, the markers
    serve coherence, not cost ([SelfCompact](https://arxiv.org/abs/2606.23525)).
  - Step count, not context length, drives much long-horizon decay, and naive truncation decays
    faster than natural history ([arXiv:2609.01660](https://arxiv.org/abs/2609.01660)).

## License

MIT
