# Agentic Dev Workflow

A portable, interactive development workflow for [OpenCode](https://opencode.ai)
repositories built around [OpenSpec](https://github.com/Fission-AI/OpenSpec).

The workflow packages two user-run slash commands:

- **`/plan`** clarifies a feature with the `grilling` skill, then produces a
  `review-driven` OpenSpec change: proposal, specification deltas, conditional
  design, task list, and a required high-level `review.md`. It validates the
  plan, commits and pushes the planning artifacts on a feature branch/worktree,
  opens or updates a draft PR, and embeds the final `review.md` in its response.
- **`/implement`** applies an approved change. The main session coordinates and
  delegates each PR slice to a sequential, fresh-context worker subagent. It
  follows test-first Red–Green–Refactor, verifies with the project commands from
  `AGENTS.md`, commits and pushes scoped slices, and manages draft/ready PRs
  (including stacked PRs that target their predecessor branch).

The workflow is interactive and user-controlled: it never infers permission to
implement, merge, archive, or force-push, and generated repository artifacts are
written in English.

This repository contains the workflow as a self-contained installer skill:
[`skills/install-dev-workflow`](skills/install-dev-workflow/SKILL.md).

## Install into another repository

### Tell your agent:

Open the target repository in OpenCode and send this single prompt:

```text
Install the agentic development workflow from
https://github.com/szbotms/agentic-dev-workflow into this repository.

Fetch the repository into a temporary directory yourself and follow
skills/install-dev-workflow/SKILL.md as the installation skill. Run its checks,
install missing OpenSpec and grilling dependencies, confirm or supply this
project's verification commands, show me any file conflicts before overwriting
them, apply the workflow files, validate the schema, and report what changed.
Do not modify application code or commit changes.
```

No prior local setup is required: the agent fetches the installer skill from
GitHub itself. It inspects the repository first, asks only about unresolved
project details (most importantly the verification commands), then applies the
workflow. After installation, use `/plan <feature description>` in a new or
reloaded OpenCode session.

Prerequisites: a git repository, Node.js (for the bundled installer script and
OpenCode skills CLI), and network access when dependencies need to be
installed. The installer can install missing dependencies itself:

- the OpenSpec CLI (`@fission-ai/openspec@1.10.0`, the version this workflow is
  tested with) and its OpenCode skills/commands;
- the `grilling` and `grill-me` skills from
  [`mattpocock/skills`](https://github.com/mattpocock/skills).

Optional: to keep the installer skill in the target repository for later
checks or updates, add it once with the OpenCode skills CLI:

```sh
npx skills add szbotms/agentic-dev-workflow \
  --skill install-dev-workflow \
  --agent opencode --project --copy --yes
```

## How the workflow works

The workflow is a human-in-the-loop sequence: plan first, confirm the shared
understanding, then implement the approved plan. Nothing is merged or archived
automatically.

```mermaid
flowchart TD
    A["/plan &lt;feature&gt;"] --> B["Grilling rounds + repository research"]
    B --> C{"Shared understanding confirmed?"}
    C -->|No, refine| B
    C -->|Yes| D["Write review-driven OpenSpec artifacts + review.md"]
    D --> E["Validate, commit, push, open/update draft PR"]
    E --> F{"User starts /implement after approval"}
    F -->|Plan revision needed| A
    F --> G["Coordinator preflight: choose change, PR stack, tasks"]
    G --> H["Prepare next PR-slice branch/worktree"]
    H --> I["Fresh-context worker: tests first, implement, verify"]
    I --> J["Scoped commit + push + PR; update canonical tasks.md"]
    J --> K["Coordinator verifies Git/PR/task state"]
    K --> L{"More slices?"}
    L -->|Yes| H
    L -->|No| M["Mark verified slice PRs ready for review"]
    M --> N["User review; targeted fixes use fresh workers"]
    N --> O["User explicitly merges/archives later"]
```

### 1. Plan (`/plan`)

1. The user explicitly starts `/plan <feature description>` in a write-capable
   OpenCode agent. The planner renames the session `[PLAN] <feature>`.
2. It finds or creates the feature's dedicated branch and worktree, moves the
   session working directory there, and inspects the repository, existing
   specs, relevant code, and constraints.
3. It loads the `grilling` skill and works through the decision tree in
   numbered rounds: each question includes a recommendation, facts are
   researched rather than asked, and answers reshape the next round.
4. Once no open decision remains, the planner summarizes the agreed scope and
   waits for the user's confirmation **once** before writing artifacts.
5. It creates or updates the `review-driven` OpenSpec change: `proposal.md`,
   delta specification(s), conditional `design.md`, `tasks.md`, and the
   required `review.md` (always with a high-level task summary, Mermaid flow
   when meaningful, and optional PR-stack grouping).
6. It validates the change (`openspec validate <change>`), commits and pushes
   the planning artifacts on the feature branch, and creates or updates a
   **draft PR**. It embeds the complete `review.md` in its final response.
7. Follow-up planning revisions in the same conversation repeat steps 4–6:
   confirmed edits update the artifacts and `review.md`, revalidate, commit,
   push, update the draft PR, and embed the refreshed review. Planning never
   edits application code.

### 2. Implement (`/implement`)

1. After the plan is approved, the user explicitly starts `/implement` in a
   new or same session in the same feature worktree. The session is renamed
   `[IMPL] <feature>`.
2. The main session is the **coordinator**. It reads `AGENTS.md`, the OpenSpec
   change, `review.md`, the authoritative specs/design/tasks, and the project
   verification commands. It runs a PR-stack preflight: planned PR slices
   (even if labelled suggested) become actual separate branches and PRs. The
   implementer may also add review- or dependency-oriented slices within the
   approved scope. Multiple commits in one PR are not a stack.
3. For each slice in dependency order, the coordinator prepares or reuses its
   branch/worktree. The first slice targets the integration base (normally
   `main`); each dependent slice starts from its predecessor's tip and its PR
   targets that predecessor branch for an incremental diff.
4. The coordinator dispatches **one fresh-context worker subagent** for the
   slice. The worker receives only a compact brief written to disk: change ID,
   slice and task IDs, worktree/branch/base, predecessor references,
   verification commands from `AGENTS.md`, and permissions. It does not inherit
   the parent conversation or the previous worker's context.
5. The worker loads `openspec-apply-change` for its assigned tasks and follows
   test-first **Red → Green → Refactor**: add or update the focused automated
   test, confirm the expected failure, implement until it passes, then refactor.
   Pure docs/tooling/config work may use validation instead of behavior tests.
6. The worker runs the task verification and the project verification commands
   from `AGENTS.md`, marks only fully verified tasks complete in the canonical
   `tasks.md`, commits scoped changes with conventional commit messages,
   pushes the branch, and creates or updates the slice PR. It returns a compact
   handoff report; narrative transcripts stay out of the coordinator.
7. The coordinator checks the actual branch, commit, working tree, remote/PR
   head/base, and task checklist rather than trusting only the summary. It
   continues to the next slice only when prerequisites are verified and
   published, and stops for the user on requirement, design, safety, or scope
   questions.
8. While a slice is in progress its PR stays **draft**. After the slice is
   implemented, verified, committed, and pushed, that slice's PR is marked
   **ready for review**. A single-PR feature becomes ready after its first
   successful iteration. Blocked, failing, or unverified work is never marked
   ready.

### 3. Review, fixes, and closure

- Review happens on the ready PR(s); stacked PRs are reviewed independently
  against their predecessor base.
- Fixes requested in review for an existing PR use a new fresh worker; the PR
  returns to draft while fixes are in progress and becomes ready again after
  the fixes are verified and pushed.
- If implementation reveals a requirement, design, or scope change, stop and
  return to `/plan` so the artifacts and `review.md` are revised before coding
  continues.
- **Merge and archive are separate explicit user actions.** Completing tasks or
  getting PR approval does not authorize either one.
- Feature branches and worktrees are kept after completion; they are not
  deleted automatically.
- `tasks.md` is the single canonical progress source. `review.md` is a
  high-level orientation summary and is refreshed when planning sources change,
  not just when task checkboxes change.

## What gets installed

| Target path | Purpose |
| --- | --- |
| `.opencode/skills/plan/SKILL.md` | Interactive planner (`/plan`) |
| `.opencode/skills/implement/SKILL.md` | Coordinator/worker implementer (`/implement`) |
| `.opencode/commands/plan.md` | `/plan` slash command |
| `.opencode/commands/implement.md` | `/implement` slash command |
| `openspec/schemas/review-driven/` | Local schema and templates adding required `review.md` |
| `openspec/review-template/README.md` | Review generation rules and optional PR-stack format |
| `docs/testing-readability.md` | Arrange/Act/Assert test readability guidelines |
| `AGENTS.md` (managed blocks) | Workflow rules and the project's verification commands |
| `.opencode/workflow/manifest.json` | Installed workflow version and file hashes for updates/conflicts |

In addition, OpenSpec installs its own `openspec-*` skills and `opsx-*`
commands plus `openspec/config.yaml` if they are missing, and the skills CLI
installs `grilling`/`grill-me` (by default into the project's `.agents/skills`
directory with `skills-lock.json`).

The installer preserves existing `AGENTS.md` content outside its managed
markers, never edits application code, never touches existing OpenSpec specs or
active changes, and does not commit or push. Re-running the installer updates
unmodified managed files from a newer workflow version and reports locally
modified files as conflicts before overwriting them.

## Project verification commands

The generalized `implement` skill does not hardcode a package manager or build
tool. It reads the `Project verification commands` section of `AGENTS.md`, which
the installer detects from the repository and/or fills in from the user's
answers. Keep that section aligned with the project's real test, typecheck,
build, lint, or other required checks.

## Repository layout

```text
skills/install-dev-workflow/
├── SKILL.md                       # installer workflow followed by the LLM
├── scripts/install.mjs            # deterministic check/apply implementation
└── assets/
    ├── workflow.json              # workflow version metadata
    ├── agents/AGENTS.workflow.md  # reusable AGENTS.md rules fragment
    ├── docs/testing-readability.md
    ├── opencode/
    │   ├── commands/{plan,implement}.md
    │   └── skills/{plan,implement}/SKILL.md
    └── openspec/
        ├── schemas/review-driven/ # schema.yaml + templates
        └── review-template/README.md
tests/install.test.mjs             # installer behavior tests
```

For direct diagnostics of the installer in a target repository:

```sh
node skills/install-dev-workflow/scripts/install.mjs check --target /path/to/repo
node skills/install-dev-workflow/scripts/install.mjs apply --target /path/to/repo
```

`check` is read-only. `apply` requires a written confirmation flow from the
skill when conflicts exist; pass `--force` only after the user approves
overwriting conflicting managed files.

## Development

The workflow repository has no runtime dependencies. Run its tests with:

```sh
npm test
```
