## Development workflow

Development uses user-run, interactive OpenSpec planning and implementation
workflows in OpenCode.

1. Invoking `/plan` loads the `plan` skill. It clarifies the feature with the
   `grilling` skill, researches the repository, and waits for the user to
   confirm shared understanding before writing planning artifacts.
   Once shared understanding is confirmed, it creates the full `review-driven`
   artifact set: proposal, specification deltas, conditional design, tasks, and
   required `review.md`. Existing changes retain their schema unless the user
   approves migration. After validation, the planner commits and pushes its own
   finalized planning artifacts and creates or reuses a draft feature PR. Later
   confirmed planning revisions are also committed and pushed. The planner
   embeds the complete updated `review.md` in its response after each finalized
   planning iteration.
2. The user explicitly starts `/implement` for an approved change, preferably
   in a new session in the same feature worktree. The `implement` skill loads
   `openspec-apply-change`, implements and verifies the tasks, and commits and
   pushes verified slices and subsequent fixes. Each PR slice is delegated to a
   sequential fresh-context worker subagent with a compact brief from disk.
3. After the first successful implementation iteration and subsequent finalized
   fixes, the implementer marks the feature PR ready for review. An iteration
   may deliver a coherent planned slice; remaining scope must be reported
   explicitly. Keep existing PRs draft while work is in progress. Never mark
   blocked, failing, or unverified work ready. For stacks, apply this lifecycle
   to each slice's own PR and correct dependency base, not one cumulative
   feature PR. Reuse matching PRs instead of creating duplicates.

These are interactive workflows controlled by the user, not a label-triggered
automation loop. Do not infer permission to implement from a planning request,
to advance stages from PR approval, or to merge/archive from task completion.
Merge and archive require separate explicit user authorization.

Detailed workflow instructions live in `.opencode/skills/plan/SKILL.md` and
`.opencode/skills/implement/SKILL.md`; command entry points live under
`.opencode/commands/`. The `Project verification commands` section below holds
the repository-specific verification steps used by the workflow. OpenSpec
skills and commands installed under `.opencode/` provide the generic OpenSpec
artifact and apply operations.

## Feature isolation and Git permissions

- Before writing planning artifacts or implementation, reuse or create the
  feature's dedicated branch and worktree. The implementer reuses the planner's
  workspace. Never create duplicates or repurpose an unrelated checkout.
- Use the selected worktree for all subsequent commands and edits, and move the
  session directory there when the harness supports it. Do not carry
  uncommitted work without clarification.
- In Plan mode, research and discuss only. Branch/worktree creation, artifact
  writes, implementation, commits, pushes, and PR mutations wait for a
  write-capable agent.
- Both skills may publish their feature branch and set its upstream on the
  configured push remote (or origin when it is the sole remote). Ask if the
  destination is ambiguous or existing remote history is unexpected. Default
  branch naming is `feature/<change-id>` unless the repository establishes
  another convention.
- Commit only owned, scoped changes, inspect the staged diff, and use
  conventional commit messages. Never include unrelated work or secrets.
- Never work directly on main/master, a protected/default branch, or detached
  HEAD within these feature workflows. Never force-push, rewrite history, or
  silently discard work. Feature-scoped stack branches/worktrees, their remote
  publication, and PR creation are authorized without extra approval, including
  stacks introduced by the implementer for review or deployment dependencies.
  Planned PR slices in approved artifacts must become separate branches and
  PRs; dependent PRs target their predecessor branch for incremental diffs.
  Multiple commits in one PR are not a stack. The implementer may add further
  review/dependency-oriented slices within approved scope and must record the
  delivery map in `tasks.md`, `review.md`, and PR descriptions.
- Report commit, push, and PR results accurately; a successful push does not
  imply PR creation succeeded. Do not merge or archive automatically.
- Session titles use the fixed prefix `[PLAN]` or `[IMPL]`, followed by a short
  English description of the actual feature/change. Replace an old workflow
  prefix rather than stacking prefixes.

## Language of generated work

All created or updated artifacts must be in English, regardless of the chat's
language: code/identifiers, comments, documentation, OpenSpec artifacts,
diagram labels, branch names, commit messages, PR titles/descriptions/comments,
and session subjects. Conversational explanations may follow the user's
language. Preserve required product localization, exact external identifiers,
and quoted source text; this rule does not authorize translating existing
user-facing copy or renaming unrelated code.

## Planning with OpenSpec

All planning lives under `openspec/`:

- `openspec/config.yaml` — project context/rules and the default schema
  (`spec-driven`).
- `openspec/specs/` — living specifications.
- `openspec/changes/<change-id>/` — active change artifacts.
- `openspec/changes/archive/` — explicitly archived changes.
- `openspec/schemas/review-driven/` — local schema forked from OpenSpec 1.10.0's
  `spec-driven`, including the canonical review template and required review
  artifact after the source artifacts and tasks.
- `openspec/review-template/README.md` — review generation rules and the optional
  PR-stack format.

Write planning artifacts in English. Use `review.md` for high-level orientation,
not as an independent source of requirements. It separates Problem Statement
and Proposed Solution, includes high-level implementation tasks, and includes a
Mermaid diagram when the feature has a meaningful flow. Refresh it when the
planning sources change, not merely when task completion checkboxes change.

Suggested PR stacks optimize for review simplicity as well as functional
boundaries. A preparatory PR may add no standalone functionality if it makes
later reviews easier, such as separating a mechanical refactor. Record each
slice's purpose, review benefit, and dependencies in `tasks.md` and summarize
them in `review.md`. Keep slices coherent and verifiable; independent feature
delivery or deployment is not required for each PR. Proposing a stack is optional
when planning a feature; once the approved artifacts explicitly describe PR
slices (even as a suggested stack), the implementer must create actual separate
branches and PRs without asking again. Commits within one PR are not a stack.
The implementer may introduce additional PR slices autonomously within the
approved scope for clearer reviews or genuine preparation/deployment
dependencies. Announce and record the delivery map in `tasks.md` and
`review.md`; this alone does not require another approval gate. Dependent PRs
target their predecessor branch so their diffs are incremental. User overrides,
scope/design changes, and unsafe history-changing operations still require
explicit decisions. Stacking does not authorize deployment, merge, force
pushes, or archive.

Use the CLI's returned paths, dependencies, and instructions rather than
assuming artifact locations or bypassing blocked states. The planning skills
`openspec-propose` and `openspec-update-change`, and implementation skill
`openspec-apply-change`, are installed under `.opencode/skills/`.

Useful CLI commands (requires `@fission-ai/openspec` on PATH):

```bash
openspec list
openspec status --change <id> --json
openspec instructions apply --change <id> --json
openspec validate <id>
openspec schema validate review-driven
```

## Tests and verification

Automated tests are required for every observable behavior change:

- Planning must include explicit tasks to add/update and run the necessary
  tests, including the minimal test harness if the affected area lacks one.
- Implementation must use test-first Red–Green–Refactor: add/update the focused
  test before production code, confirm the expected behavior failure (RED),
  implement to pass (GREEN), then refactor while keeping tests green. Tests
  written only after implementation do not meet this requirement.
- Map acceptance criteria and observable behavior to meaningful passing tests.
  Missing coverage, disabled/skipped required tests, and failing tests block
  completion. Never mark partial, deferred, or unverified tasks complete.
- Pure docs/tooling/config changes that do not alter observable behavior may
  state that explicitly and use appropriate validation instead of behavior
  tests. Do not use this exception to bypass tests for actual behavior changes.
- Run each task's verification and the project-specific commands listed in the
  `Project verification commands` section of this file. Report environment
  blockers or checks that could not run; do not claim they passed or silently
  change unrelated configuration to fix them.

Inspect the affected area for its current harness before planning tests. If none
exists, include the minimal one needed, such as Playwright for browser behavior
or a lightweight unit-test runner for pure logic.

Follow [`docs/testing-readability.md`](docs/testing-readability.md) when writing
or refactoring tests; it documents the project's Arrange/Act/Assert readability
pattern and suite-scoped setup/assertion helpers.

## Images and design references

Read user-provided design assets and relevant issue/PR attachments when they
are available. Treat specified layout, components, states, colors, typography,
spacing, and responsive/accessibility behavior as requirements, and reference
the actual sources in the planning artifacts. Do not assume attachments were
automatically downloaded; if an asset cannot be accessed, report it and ask
for an accessible reference instead of inventing its contents.
