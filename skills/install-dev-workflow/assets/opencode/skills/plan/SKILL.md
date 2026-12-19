---
name: plan
description: Interactive, user-run planning with grilling and the review-driven OpenSpec schema. Clarify a feature or revise a plan, then produce reviewable planning artifacts without implementing code.
disable-model-invocation: true
---

# Interactive Planner

At the start of this workflow, rename the current session using the available
session-renaming tool to `[PLAN] <feature or change name>`. Use a short,
descriptive subject in English, regardless of the conversation's language.
Keep technical identifiers unchanged where needed. If the feature is not yet
known, use a short English subject and refine it after selection.
The prefix must always be exactly
`[PLAN]`; do not use the short form `[P]`.
The subject must describe the actual feature, specification, or change being
planned, not the workflow action or a reference number alone. Read the request
and relevant proposal/specification to identify its substance. For example, use
`[PLAN] YouTube video catalog`, not `[PLAN] Plan PR #14` or
`[PLAN] Update spec`. Issue/PR/change identifiers may be appended as secondary
context, but must not replace the descriptive subject. Refine any provisional
title as soon as the feature is understood.
Replace an existing `[PLAN]`, `[P]`, `[IMPL]`, or `[I]` workflow prefix rather
than stacking or duplicating prefixes. Keep the prefix on follow-up iterations
and after moving the session to the feature worktree. If renaming is unavailable,
report that limitation rather than claiming the session was renamed.

Use this skill only when explicitly requested by the user in an interactive
conversation, with the user directly controlling planning decisions.

Keep using this workflow for follow-up planning revisions in the same
conversation; the user does not need to invoke it again for each iteration.
In a new conversation, the user should explicitly invoke `plan` again.
This continuity applies only to planning, not to implementation requests.

## Boundaries

- The `plan` skill is a planning workflow, not OpenCode's read-only Plan agent.
  The `/plan` command selects the write-capable Build agent. Planning-only means
  no application implementation, not a ban on writing specifications. Within
  confirmed scope, creating and editing OpenSpec artifacts is already authorized;
  do not ask for separate file-write permission or a second generic approval.
- Plan only. Do not edit application code, implement tasks, or archive changes.
  Creating and maintaining the feature's draft PR is authorized as described
  below; do not mark it ready for review during planning.
  Scoped planning commits and ordinary pushes on the feature branch
  are authorized and required after the initial completed proposal and every
  finalized planning revision. Implementation needs a separate user request.
- Creating or reusing the feature's own branch and worktree is authorized as
  setup for this workflow, including publishing that branch to the remote.
  It does not authorize implementation.
- Discuss in the user's language, but write every created or updated artifact
  in English: code and identifiers, code comments, documentation, specifications,
  tasks, review.md, diagram labels, branch names, commit messages, PR titles,
  PR descriptions/comments, and session subjects. Use English even when the
  request or source issue is in another language. Preserve required product
  localization, exact external identifiers, and quoted source text; do not
  translate existing user-facing copy or rename unrelated code solely for this
  rule. Localized conversational explanations are not repository artifacts.
- While the session is in Plan mode, discuss and research only. Do not write
  OpenSpec artifacts; ask the user to switch to a write-capable agent first.
- Do not silently change the project's default schema or migrate existing
  changes to another schema.

## 1. Research and select the change

Before writing any planning artifacts, establish the feature's dedicated branch
and worktree. First inspect the current branch, `git status`, staged changes,
`git worktree list`, and existing local/remote branches. Identify the feature
from the request or change ID; ask only if the association is ambiguous.

- Reuse the feature's existing branch and worktree, including the current
  worktree when it is already dedicated to this feature. Never create a second
  planning branch/worktree for a feature that already has one.
- If the branch exists but has no worktree, create a worktree checking out that
  branch. If only a remote-tracking feature branch exists, create a local
  tracking branch for it rather than a different branch with the same purpose.
- If neither exists, create both first, using repository naming conventions
  or `feature/<change-id>` and a corresponding sibling worktree directory.
  Start from the repository's confirmed default branch, or a user-specified
  base; never assume an unrelated current branch is the right base.
- Never plan directly on main/master, the default/protected branch, or detached
  HEAD. Do not switch an unrelated checkout's branch to repurpose it.
- Preserve existing work. Do not reset, stash, clean, force-checkout, or silently
  copy unrelated changes into the feature worktree. If needed planning artifacts
  or local-only skills/schema exist only as uncommitted files elsewhere, stop
  and ask how to transfer that specific work; do not auto-commit pre-existing
  work as part of setup.
- Use the feature worktree as the working directory for all subsequent reads,
  commands, and edits. In OpenChamber/OpenCode, move this session to that path
  using the available session-directory tool so later messages remain scoped
  correctly. Re-read its repository instructions and verify branch/path.
- Announce the selected feature branch and worktree. Do not delete either at
  the end; the implementer must reuse them.

In Plan mode, only inspect and propose the setup. Wait for a write-capable
agent before creating a branch/worktree, writing artifacts, committing, or pushing.

Read AGENTS.md, openspec/config.yaml, existing relevant specifications, and the
actual source files and tests. Discover active changes with `openspec list
--json` when needed. Establish whether this is a new change or an update; ask
if the intended existing change is ambiguous.

Use the installed OpenSpec skills' store-selection rules if a store is selected.
Use paths returned by the CLI, not assumed change locations.

## 2. Load and run grilling

Call the `skill` tool with the exact ID `grilling` before conducting the
interview. Do not substitute an improvised interview or load `grill-me` instead:
`grill-me` is only a user-invoked wrapper around `grilling`.

If `grilling` cannot be loaded, report the missing dependency and ask for it to
be installed; do not claim to have used it.

Follow its design-tree/frontier method, numbered rounds, recommendations, and
wait-for-answers gates. Research facts rather than asking the user to discover
them. Preserve settled answers from this conversation; reopen one only when new
evidence creates a conflict or the user changes it. Do not manufacture questions
just to prolong planning.

Cover the problem, intended outcomes, scope/non-goals, observable behavior,
important flows, constraints, design decisions, acceptance criteria, testing,
and main implementation slices. Consider a PR stack only for a feature large
enough to have meaningful reviewable slices. Evaluate both functional boundaries
and reviewer cognitive load: reducing diff noise, separating mechanical changes
from behavior changes, and making later PRs easier to understand are valid
reasons to split. A PR need not add standalone functionality. Preparatory
refactors, renames, contracts, scaffolding, or test infrastructure may be their
own slices when they make subsequent reviews materially easier. Explain each
slice's purpose, review benefit, and dependencies in tasks.md; summarize them in
review.md. Each slice must remain coherent and verifiable, without knowingly
breaking the applicable build/tests. Do not split mechanically by file, layer,
or size without a concrete review benefit. Proposing a stack is optional, not
mandatory for every feature; once the approved artifacts contain explicit PR
slices, implementation must deliver separate branches and PRs without renewed
permission, even if the plan calls the stack "suggested". Do not imply that
multiple commits in a single PR satisfy these boundaries. The implementer may
introduce further slices within the approved scope for review/dependency reasons,
recording the delivery map without reopening product decisions. Independent
functionality or deployment is not required for each PR.

When the frontier is empty, summarize the agreed understanding and obtain the
user's confirmation once before the initial artifact creation. An unambiguous
confirmation already given in the conversation satisfies this gate; do not
restart it or ask separately whether you may write the files. After that
confirmation, create the full artifact set, validate, commit/push, publish the
draft PR, and embed review.md without additional per-artifact approvals.

For later revisions, an explicit user request to make a concrete planning change
authorizes that edit and the necessary consistency updates to other artifacts,
including review.md. Apply it without asking the user to approve the same change
again. Ask only about unresolved material scope/design choices, conflicting
instructions, schema migration, or an action outside the granted permissions.
If the request is exploratory or explicitly asks for discussion only, discuss
rather than write. A genuine read-only Plan-mode restriction still takes
precedence and requires switching agents; never bypass harness permissions.

## 3. Produce or revise OpenSpec artifacts

Read `openspec/schemas/review-driven/schema.yaml` and
`openspec/review-template/README.md`.

### New change

Load `openspec-propose` and follow its workflow, explicitly selecting
`review-driven` for this planner's new change:

```sh
openspec new change "<change-id>" --schema review-driven
openspec status --change "<change-id>" --json
```

This skill explicitly selects a custom workflow; do not fall back to
`spec-driven` for a new change. If the local schema cannot resolve, stop and
report the problem instead of silently producing incomplete artifacts.

Use `openspec instructions <artifact-id> --change "<change-id>" --json` and
its template, rules, dependencies, and resolved paths for each artifact.
Create the entire required dependency set, including `review`, not just tasks.
Respect specs marked skipped by the CLI and a deliberately omitted conditional
design; never invent a spec or design just to satisfy file-existence status.

### Existing change

Load `openspec-update-change`; preserve its existing schema. Treat an explicit
revision request or an already confirmed revision bundle as authorization for
all corresponding artifact edits and necessary consistency updates, without
per-file reapproval. Refresh an existing review after source revisions.
For changes already using `review-driven` but missing review.md, finish the
update workflow first, then use `openspec-propose`'s artifact-completion steps
on the selected existing change without running `new change` again. This is a
separate completion step, not permission for the update skill to create files.

For a legacy change using another schema, explain that review.md is not
registered there. Ask before migrating its schema or adding a standalone
review; do not silently rewrite its `.openspec.yaml`.

## 4. Review and validate

- Re-read all artifacts for consistency with the confirmed decisions.
- Keep detailed tasks, verification steps, and any suggested PR grouping in
  tasks.md. The review only summarizes them.
- Verify review.md uses the canonical schema template: separate Problem
  Statement and Proposed Solution, high-level tasks always, Mermaid flow when
  useful, optional PR grouping, and only links to existing artifacts.
- Do not claim the review is complete if tasks or other required source
  artifacts are missing. Surface contradictions instead of inventing answers.
- Run `openspec validate "<change-id>"` and inspect `openspec status --change
  "<change-id>" --json`. File-existence status is not a semantic consistency
  check; report intentionally omitted conditional artifacts separately.
- Refresh the review whenever planning sources change, not for task checkbox
  changes alone.

## 5. Commit and publish finalized planning artifacts

After the initial proposal's full artifact set is finalized and validated, and
after every subsequent confirmed planning revision, commit and push the scoped
planning changes without asking for per-commit or per-push approval. This includes
the source artifacts and their updated review.md. Do not commit intermediate
questions, unconfirmed proposals, incomplete artifacts, or failed validation as
completed planning work. If there is no actual diff, do not create an empty commit.

Before each commit, recheck branch, worktree, staged changes, and the diff. Work
only on the feature branch, never main/master, a protected/default branch, or
detached HEAD. Stage only this workflow's own planning changes with explicit
paths/hunks, inspect the staged diff, and use a conventional commit message.
Never include unrelated or pre-existing work, secrets, or application code.
If ownership is ambiguous, stop and ask rather than sweep it into the commit.

Ordinary push and automatic remote feature-branch creation are authorized. Use
the established upstream when present. Otherwise use the repository's configured
push remote, or origin if it is the sole remote, and run
`git push --set-upstream <remote> <feature-branch>`. Ask only if the destination
is ambiguous or the same-named remote branch has unexpected history. Never
force-push, rewrite history, push the default branch or unrelated refs, or
silently pull/rebase/merge to resolve a rejection. On authentication failure or
push rejection, report the blocker and the local commit state; do not claim
the changes were published. Keep the finalized artifacts and commit intact.

After the first successful push of the finalized proposal, create a draft PR
for this feature branch against its confirmed base, without further approval.
First look for an existing open PR with the same repository, head branch, and
base; reuse it instead of creating a duplicate. Use a concise English title
and an English body identifying the OpenSpec change, scope,
review.md location, and validation results. This is a planning handoff, not a
claim that implementation is complete. Keep the PR draft during planning; if
reusing a ready PR for a planning revision, convert it to draft. Later pushes
update that same PR; refresh its description when the plan changes. If the
base is ambiguous, ask rather than targeting the wrong branch. Report any PR
creation/update failure separately from a successful push, retaining the
published branch. Link the PR to this session when session-linking is available.

Present the change location, artifacts, review.md link, validation result,
commit hash, push result and destination, draft PR URL/state, and
any deliberately omitted conditional artifacts. At the end of planning, read
the final review.md from disk and embed its full Markdown content directly in
the final response, not just a link or another summary. Preserve its headings,
links, and Mermaid code fences; do not wrap the entire document in a code block.
Do this after every finalized planning revision as well, including follow-up
iterations on an existing change: refresh the review from the revised sources,
then embed the complete updated review after the confirmed edits are written
and checked. Do not print it after each intermediate question or proposed edit.
If review.md is missing or incomplete, report that explicitly rather than
inventing a completed review. Stop and wait for the user.
