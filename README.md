# opc-compact

<img
  width="1280"
  height="720"
  alt="opc-compact-demo"
  src="https://github.com/user-attachments/assets/eaa3b1e9-32a8-43f1-9569-2a186206419f"
  />

## Overview

OpenCode ships its own auto compaction, which triggers at 85% usage (default). This plugin only
adds a means for the model to call the compaction tool proactively. The plugin includes additional
components to improve the model's likelihood of calling compaction, provide guidance on optimal
timing to call compaction, and enhance the quality the compaction output.

## Install

### Package load from GitHub

```sh
opencode plugin add github:Burhan-Q/opc-compact#main
```

or manually add to plugins list in your OpenCode config file:

```json
{
  "plugins": ["github:Burhan-Q/opc-compact#main"]
}
```

- Including `#main` follows the branch and auto-updates (checked at startup and every 24 hours).
- A bare `github:Burhan-Q/opc-compact` or `#v0.1.0` tag stays on the version it installed until
  `opencode plugin update`; a full commit hash is pinned permanently.

### Add via path

Registers a single `opc-compact` plugin covering the compact tool, the usage markers, and the
summary-quality hook. You can create a symlink to the cloned repo into the OpenCode plugins
directory, either globally (recommended) or per-project.

```sh
git clone https://github.com/Burhan-Q/opc-compact.git
cd opc-compact

# Symlink to global plugins (recommended)
ln -s $(pwd) ~/.config/opencode/plugins/

# Or symlink to project plugins
ln -s $(pwd) /path/to/project/.opencode/plugins/
```

You can instead include the path to plugin repo in the global or local `opncode.json(c)` config.
This is not required if the symlink of the directory was created.

```json
{
  "plugins": ["/path/to/opc-compact"]
}
```

Alternatively, you can symlink the `index.ts` file instead of the entire project directory.

```sh
cd path/to/opc-compact
ln -s "$(pwd)/index.ts" ~/.config/opencode/plugins/opc-compact.ts
```

## Plugin details

The plugin is composed of three components:

<details><summary><code>compact</code>: registers the OpenCode <code>/compact</code> command as a
  tool the model can call.</summary><br>

  - The model triggers a compaction itself, no defined usage threshold.
  - OpenCode applies the compaction at the next safe step boundary.
  - Repeated compaction requests merge into a single pending one.

</details>

<details><summary><code>usage</code>: injects context-usage percentage markers, indicating the
  %-used of the context window.</summary><br>

  - Starting at 20%, a marker message is sent every 10%, no estimated usage guessing.

  - Model provided with a "compact-or-continue" checklist:
    - Is the current sub-task completed as a self-contained unit?
    - Could its outcome so far fit in 3–5 citable facts?
    - Has there been real progress since the last marker?
    - Is the model stuck repeating failed attempts?

  - After each compaction, one re-orientation marker tells the model to:
    - Re-derive its active obligations from the summary.
    - Re-read files before editing them.
    - Treat removed reasoning and tool output as unverified until checked.
    - Do not re-run searches whose results are recorded.

</details>

<details><summary><code>summary-quality</code>: a hook that appends priority requirements to the
  compaction summary prompt.</summary><br>

  - Keep constraints, rules, and how-to-work directives verbatim.
  - Record exact paths, commands, errors, and workspace state.
  - List findings and mistakes before remaining actions.
  - Keep the stated next action consistent with the recorded state.
  - State what the compaction removed and what needs re-verification.

</details>

## Why this design

- **Tool & markers, not a threshold**
  - A `compact` tool without a checklist performs like a fixed-interval schedule, 5.4 points
    below the full system ([SelfCompact][self-compact]).
  - Models judge their own context state poorly, so the markers supply the measured number
    ([SelfCompact][self-compact]).
  - Proactive compaction improved results without context overflow; length-triggered compaction
    performed worse than no compaction ([AutoCompact][auto-compact]).
  - Prompting alone rarely induces proactive compaction
    ([AutoCompact][auto-compact]).
  - A specific checklist passed 10/10 tests versus 5/10 for a generic self-check
    ([Context Rot in Coding Agents](https://arxiv.org/abs/2607.17937)); the marker checks phrase
    its findings with [CaT/SWE-Compressor][cat-swe-compress]'s boundary signals.
  - Performance degradation correlates with repeated failures, not length
    ([Context Rot in Long-horizon Search](https://arxiv.org/abs/2606.29718)), so the checklist asks
    about progress and stuck states.

- **Suppress conditions**
  - 40.4% of summarizations degrade the answer; suppressing badly timed ones adds 11.5 points in the
    best case ([SelfCompact][self-compact]).
  - The tool description lists when not to compact: mid-derivation, mid-search, or when needed
    details live only in this context.

- **Summary quality**
  - 5–64% of validated continuations break under compaction, depending on the summary writer
    ([Compact-Bench][compact-bench]).
  - Swapping only the summary writer moved SWE-Verified 49.0 → 55.5
    ([CompactionRL](https://arxiv.org/abs/2607.05378)).
  - Holding the summary writer fixed, changing only the prompt moved continuation quality 16/22 →
    19/22 ([Compact-Bench][compact-bench]).
  - Model-written summaries keep ≤16% of recurring details; mechanical extraction keeps 79.1%
    ([Compact-Bench][compact-bench]).
  - Real sessions drop how-to-work and what-not-to-do rules about 6× more than build specs
    ([Benchmarks Are Surprisingly Compaction-Friendly](https://arxiv.org/abs/2610.31778)).
  - A summary that records a blocker while proposing to finish contradicts itself, so the hook
    requires the next action to match the recorded state
    ([AutoCompact][auto-compact]).

- **Re-orientation**
  - Checkpoints that declare what they removed beat model-written summaries on commitments and
    recall, especially for small models ([Maximising Transparency in Context Compaction](https://arxiv.org/abs/2610.20116)).

- **Limits**
  - Compaction saves cost only when the conversation is about 10× the summary (roughly 150k tokens
    at OpenCode's ~15k verbatim keep), or when the prompt cache has expired; below that, the markers
    serve coherence, not cost ([SelfCompact][self-compact]).
  - Step count, not context length, drives much long-horizon decay, and naive truncation decays
    faster than natural history ([How Fast Do Agents Rot?](https://arxiv.org/abs/2609.01660)).

## License

MIT

[cat-swe-compress]: https://arxiv.org/abs/2512.22087
[self-compact]: https://arxiv.org/abs/2606.23525
[auto-compact]: https://arxiv.org/abs/2610.02163
[compact-bench]: https://arxiv.org/abs/2610.31710
