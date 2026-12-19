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
