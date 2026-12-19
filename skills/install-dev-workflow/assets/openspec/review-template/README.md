# OpenSpec Review Template

An English-language, high-level review companion to a change's existing OpenSpec artifacts. The template adds a `review.md`; it does not replace or modify the standard artifacts.

## Contents

- `../schemas/review-driven/templates/review.md`: the canonical review template.
- This file: generation rules and the optional PR-stack format.

## Usage

Use `openspec/schemas/review-driven/templates/review.md` (relative to the project root) to generate a `review.md` alongside a change's `proposal.md`, `design.md`, `tasks.md`, and change specifications, where those artifacts exist.

Read the available source artifacts first. Generate the final review once the specification and implementation tasks are available, and refresh it whenever relevant source artifacts change. If task planning is not yet available, do not invent a task list or present the review as complete.

The project-local `review-driven` schema extends the OpenSpec 1.10.0 `spec-driven` workflow with a required `review` artifact after the source artifacts and tasks. Its apply prerequisites include both `tasks` and `review`. The standard templates were forked from `@fission-ai/openspec@1.10.0`; review guidance and optional PR grouping are project customizations.

Invoke the interactive `plan` skill explicitly (for example, ask the agent to use `@plan` or run `/plan`). It loads `grilling`, waits for shared-understanding confirmation, and selects `review-driven` for new changes. The global `grilling` skill must be installed for the interactive user.

For direct CLI usage:

```sh
openspec new change "<change-id>" --schema review-driven
openspec status --change "<change-id>" --json
openspec instructions review --change "<change-id>" --json
```

The CLI supplies templates and dependency status; an agent still writes and checks the artifacts. Schema status checks file existence, not the semantic accuracy or freshness of the review. Validate the schema with `openspec schema validate review-driven`.

The default in `openspec/config.yaml` remains `spec-driven`; the interactive `plan` skill explicitly selects `review-driven` for new changes. Existing changes retain their schema unless explicitly migrated. A conditionally omitted design can still appear missing in file-existence status; follow the installed OpenSpec workflow's documented conditional-artifact handling rather than creating a filler document.

## Generation Rules

1. Write all headings and content in English.
2. Optimize for high-level understanding by human reviewers while remaining understandable to an AI agent.
3. Keep the review readable in a few minutes. There is no fixed word limit.
4. Treat the source artifacts as authoritative. Never introduce new requirements, decisions, tasks, or unsupported rationale. When sources conflict, surface the conflict rather than resolving it silently.
5. Separate the problem from the proposed solution. Use `What Changes` for concrete behavior changes, not a repetition of the solution summary.
6. Include a Mermaid diagram when the feature has a meaningful flow or process. Prefer a flowchart, but use another Mermaid type when it communicates the process better. Show only the important steps and branches supported by the specification. Omit the section when no useful flow exists.
7. Always include a high-level implementation task list derived from `tasks.md`. Summarize the main work items and intended outcomes; do not copy every checklist item or duplicate completion status.
8. Suggest a PR stack only when the feature is sufficiently large and meaningfully divisible. Evaluate both functional boundaries and reviewer cognitive load. A PR need not add standalone functionality: separating preparatory refactors, mechanical renames, contracts, scaffolding, or test infrastructure is valuable when it reduces noise or makes later PRs easier to review. Explain each slice's purpose, concrete review benefit, and dependencies. Keep slices coherent and verifiable with applicable build/tests passing. Do not split mechanically by files, layers, or size without a review benefit, and do not imply each dependent PR is independently deployable.
9. Keep detailed tasks and their PR grouping, when used, in `tasks.md`. Summarize that grouping in `review.md`. If proposing a new grouping, update the task plan first through the project's normal planning workflow; do not let the review become its sole source.
10. Treat PR boundaries and dependencies as a delivery plan, not functional requirements. A stack need not be proposed for every feature, but explicit PR slices in approved artifacts require actual separate branches and PRs, even if labelled suggested; commits in one PR do not satisfy that plan. The implementer needs no additional authorization to create these branches/worktrees and PRs. It may also introduce further slices within the approved scope for review clarity or preparation/deployment dependencies; record delivery changes here and in tasks.md. Do not silently collapse planned PRs. Dependent PRs target predecessor branches for incremental diffs. No stack grants permission for deployment, merge, or history rewriting.
11. Omit optional sections and out-of-scope notes that have no meaningful source-backed content. Remove all placeholders, instructional comments, and illustrative diagram content from the generated review.
12. Link only to existing source artifacts using paths relative to `review.md`. Refresh the review when those artifacts change; do not edit the review alone to change scope or requirements.

## Optional PR-Stack Format

For a sufficiently large, meaningfully divisible feature, replace the flat list under `Implementation Overview` with this structure. Keep a flat list for smaller or tightly coupled changes.

```markdown
## Implementation Overview

Suggested PR stack; boundaries may be refined during implementation.

### PR 1 — <Reviewable work slice>

Purpose and review benefit: <Why this work is separated and how it simplifies this or a later review; standalone functionality is not required.>

- <High-level task and intended outcome.>
- <Another high-level task and intended outcome.>

### PR 2 — <Next reviewable work slice>

Depends on: PR 1.

Purpose and review benefit: <What this slice delivers and how the preceding slice reduces review complexity.>

- <High-level task and intended outcome.>

Detailed tasks: [tasks.md](tasks.md).
```

List actual dependencies explicitly rather than implying that every slice depends on the previous one. Include all major work items in either format, without duplicating the detailed implementation checklist.
