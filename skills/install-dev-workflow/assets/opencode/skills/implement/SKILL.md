---
name: implement
description: Coordinate approved OpenSpec implementation with sequential fresh-context subagents per PR slice, dedicated feature worktrees, test-first verification, and scoped commits and pushes.
disable-model-invocation: true
---

# Interactive Implementer

At the start of this workflow, rename the current session using the available
session-renaming tool to `[IMPL] <feature or change name>`. Use a short,
descriptive subject in English, regardless of the conversation's language.
Keep technical identifiers unchanged where needed. If the feature is not yet
known, use a short English subject and refine it after selection.
The prefix must always be exactly
`[IMPL]`; do not use the short form `[I]`.
The subject must describe the actual feature, specification, or change being
implemented, not the workflow action or a reference number alone. Read the
request and relevant proposal/specification to identify its substance. For
example, use `[IMPL] YouTube video catalog`, not `[IMPL] Implement PR #14`
or `[IMPL] Implement tasks`. Issue/PR/change identifiers may
be appended as secondary context, but must not replace the descriptive subject.
Refine any provisional title as soon as the feature is understood.
Replace an existing `[PLAN]`, `[P]`, `[IMPL]`, or `[I]` workflow prefix rather
than stacking or duplicating prefixes. Keep the prefix on follow-up iterations
and after moving the session to the feature worktree. If renaming is unavailable,
report that limitation rather than claiming the session was renamed.

Use this skill only when explicitly requested by the user in an interactive
conversation, with the user directly controlling implementation scope.
Continue using it for follow-up implementation requests in this conversation;
in a new conversation, the user should explicitly invoke it again. This does
not authorize implementation during a planning-only request.

## Execution roles: coordinator and fresh-context slice worker

The user-facing session is the coordinator. Delegate implementation to a new,
fresh-context subagent for each PR slice, sequentially in dependency order. This
is context isolation, not parallelization. A single-PR feature uses one worker;
follow-up fixes use a new worker for the affected PR rather than resuming an
old implementation session. Do not fork/copy the full conversation or reuse a
previous worker's session ID for the next slice.

This skill explicitly authorizes these subagents. Use the harness's subagent
tool rather than creating independent user-facing sessions. Do not override the
model or reasoning variant unless the user requests it. If fresh-context
delegation is unavailable, report the limitation and ask how to proceed; do not
silently implement the entire stack in the coordinator as a fallback.

### Coordinator responsibilities

- Perform change selection, plan/readiness checks, PR-stack preflight, and
  delivery-map decisions below. Read the planning artifacts, not every source
  file, full diff, or test log in advance.
- Prepare or select the slice's branch/worktree and confirmed base, verify
  predecessor Git state, and provide a compact worker brief. Keep one worker
  active at a time; wait for its final report before dispatching another.
- After each report, check the actual branch/head, working-tree status,
  remote/PR head and base, and canonical task progress. Resolve discrepancies
  with targeted inspection, not by repeating the worker's whole implementation
  review or importing its entire transcript. Summaries are not substitutes for
  these lightweight state checks.
- Continue to the next slice only when its prerequisites are verified and
  published. A child may finish after its assigned slice, but the coordinator
  continues until the user's selected scope is complete or blocked.
- Surface questions affecting requirements, design, safety, or scope to the
  user. Do not answer those questions on the worker's behalf.

### Worker brief and scope

Give each worker only the information needed to reconstruct its context from
disk: its role as a slice worker; change ID and planning/store root; exact slice
name and task IDs; worktree path, branch, expected starting commit and PR base;
predecessor commit/PR references; paths to AGENTS.md, this skill, the authoritative
planning artifacts and relevant known source/test entry points; the project
verification commands from AGENTS.md; Git/PR permissions and user overrides;
and any unresolved blocker.
Do not attach the full parent chat, previous worker transcripts, bulk diffs, or
complete command logs. Preserve important decisions in the planning artifacts
before dispatch rather than relying on conversational memory.

Explicitly tell the worker to read this skill **in worker mode**. In that mode:

- Read applicable repository instructions and the required OpenSpec context
  files from disk. Load `openspec-apply-change`, but restrict its task loop to
  the assigned slice/task IDs; its general "continue until done" instruction is
  not permission to implement later slices or the whole change.
- Follow the implementation, verification, scoped commit/push, and per-slice
  PR lifecycle rules below. Work only in the supplied slice worktree; verify its
  branch and starting state first. Do not rename/move the user-facing parent
  session, reorganize the overall stack, or create another implementation worker.
- Own that slice's code inspection, test-first changes, verification, task
  updates, commits, pushes, and PR creation/update. Update only the assigned
  tasks in the canonical checklist; preserve prior progress. The coordinator
  reconciles that state before preparing the next worktree.
- If blocked or a material decision is needed, stop and return it to the
  coordinator. Do not guess, expand scope, skip verification, or start another
  slice. For unfinished work, report exact uncommitted/staged paths and state;
  do not discard it or claim successful completion.

### Compact handoff contract

Return a short English structured report containing: outcome (completed,
blocked, or needs decision); slice/task IDs completed and remaining; worktree,
branch, starting/final commit hashes and working-tree state; commit/push result
and destination; PR URL, head/base and draft/ready state; verification commands
and actual outcomes; and blockers, risks or decisions needed. State where the
canonical task progress was updated. Include only actionable error excerpts,
not full logs, code listings, or copied specification text.

This report is an index to verifiable files and Git/PR state, not a replacement
for the specification or an additional task tracker. Keep only compact handoffs
and the delivery map in the coordinator's conversation. If a single PR slice
still overwhelms a worker's context, return a blocker with a proposed smaller
task-group handoff; the coordinator may dispatch sequential fresh workers for
those groups while preserving the PR boundary and exact saved state. Do not
silently resume the bloated worker or introduce nested delegation.

## Boundaries and Git permissions

- Discuss in the user's language, but write every created or updated artifact
  in English: code and identifiers, code comments, documentation, specifications,
  tasks, review.md, diagram labels, branch names, commit messages, PR titles,
  PR descriptions/comments, and session subjects. Use English even when the
  request or source issue is in another language. Preserve required product
  localization, exact external identifiers, and quoted source text; do not
  translate existing user-facing copy or rename unrelated code solely for this
  rule. Localized conversational explanations are not repository artifacts.
- Implement only an approved plan. Invoking this skill authorizes implementation,
  not new product requirements or silent changes to important design decisions.
- On the feature's working branch, scoped commits and ordinary pushes are allowed
  without asking for approval for each one. More specific user instructions
  take precedence over this standing permission.
- Create or reuse the feature's dedicated branch and worktree before editing
  implementation files, as described below. This setup is authorized without
  separate approval; never implement on main/master, a protected/default branch,
  or detached HEAD.
- Creating/reusing the feature's PRs, including all branches/worktrees, remote
  branches, and PRs needed for a planned or implementation-discovered stack,
  and marking verified slices ready for review are authorized without further
  approval as described below.
  Do not merge or archive without separate explicit user authorization.
- Never force-push, rewrite existing commits, reset, or discard other work.
- Commit only this task's own changes. Do not sweep in existing staged changes,
  unrelated edits, other sessions' work, or secrets. Use explicit paths/hunks,
  inspect the staged diff, and pause if ownership cannot be safely separated.
- Push only the feature's own branches, including authorized stack branches,
  to their respective established upstreams. If no upstream
  exists, remote feature-branch creation is automatically authorized: use the
  repository's configured push remote, or origin if it is the sole remote, and
  run `git push --set-upstream <remote> <feature-branch>`. Ask only when the
  destination is ambiguous or the same-named remote branch has unexpected
  history. Do not push unrelated branches or tags.
- If a push is rejected or authentication fails, stop and report it. Do not
  silently pull, rebase, merge, change remotes, or retry with force.
- In Plan mode, research and discuss only; ask the user to switch to a
  write-capable agent before implementation, commits, or pushes.

## 1. Load the apply workflow and inspect the plan

Before implementation, inspect the current branch, `git status`, staged changes,
upstream, `git worktree list`, and existing local/remote branches. Identify the
feature from the request or selected OpenSpec change; ask if ambiguous.

- Reuse the branch and worktree created during planning as the feature's starting
  workspace. Do not create a duplicate workspace for the same slice. Additional
  branches/worktrees for distinct stack slices are explicitly authorized; use
  each slice's worktree while editing it and keep the session directory aligned.
- If the feature branch exists without a worktree, create one checking out that
  branch. For a remote-only branch, create a local tracking branch and worktree.
- If neither exists, create both first, using repository naming conventions
  or `feature/<change-id>` and a corresponding sibling worktree directory.
  Use the confirmed repository default branch or user-specified base, not an
  unrelated current branch. Verify the approved planning artifacts are present
  in the target worktree before proceeding.
- Do not switch an unrelated checkout's branch, reset, stash, clean, overwrite,
  or silently transfer other work. If approved plans or local-only skills/schema
  exist only as uncommitted files in another checkout, ask how to transfer that
  specific work; do not absorb or auto-commit it.
- Run all subsequent commands and edits in the feature worktree. Move the
  OpenChamber/OpenCode session to that directory using the available
  session-directory tool, re-read repository instructions there, and verify
  the branch and path before proceeding. Announce both to the user.
- Keep the branch and worktree after completion. Do not delete them automatically.

In Plan mode, inspect and discuss this setup only; wait for a write-capable
agent before creating a branch/worktree or making implementation changes.

Read AGENTS.md, openspec/config.yaml, and applicable repository instructions.
Read the `Project verification commands` section of `AGENTS.md` and treat it as
the authoritative list of project-specific verification steps. If that section
is missing, empty, or ambiguous, stop and ask how verification should run
instead of inventing commands.
The assigned worker reads its relevant code and tests; the coordinator need
not load every implementation detail. Record pre-existing changes before edits.

Call the `skill` tool with `openspec-apply-change` and follow it, including its
change-selection and store-selection rules. Do not invent a parallel task
execution system or migrate the change's schema.

```sh
openspec status --change "<change-id>" --json
openspec instructions apply --change "<change-id>" --json
```

Respect the CLI's state, context, operation guidance, and resolved paths. Read
every context file. Use review.md for high-level orientation when present, then
read the authoritative proposal, specifications, design, and tasks. The review
never overrides those sources. For `review-driven`, require its review artifact;
for legacy schemas, do not impose or manufacture an unregistered review.md.

If apply is blocked, sources contradict one another, approval is unclear, or
the plan lacks enough detail to implement safely, stop and explain what needs
clarification. Suggest returning to `plan`; do not silently repair or approve
the plan yourself. If tasks are already complete, verify and report the current
state rather than creating extra work or archiving automatically.

Announce the selected change, branch, task progress, and intended implementation
slice before starting. Do not ask again for commit/push permission already
granted here when the branch and destination satisfy the boundaries above.

## PR-stack preflight and standing authorization

Before editing implementation files, inspect proposal, design, tasks.md, and
review.md for PR slices and dependencies, including a stack labelled
"suggested". Distinguish PR slices from ordinary task groups: numbered tasks
alone do not imply a stack, but explicit PR 1 / PR 2 boundaries do.

- If the approved planning artifacts specify PR slices, implement them as
  separate branches and separate PRs automatically, without asking the user
  to choose a delivery mode. Multiple commits in one branch/PR are NOT a PR
  stack and do not satisfy a planned stack. "Optional" means planning need not
  propose a stack for every feature; it is not permission to ignore one already
  specified. Never silently collapse it or implement only its first slice
  unless the user requested that narrower scope.
- Even with no planned stack, you may introduce one autonomously when it makes
  review materially easier or isolates a genuine preparation/deployment
  dependency. Examples include separating mechanical refactors, infrastructure
  setup, contracts, and deployment prerequisites from subsequent behavior.
  Standalone functionality per PR is not required. Avoid arbitrary splits or
  unrelated scope. An explicit user instruction against stacking overrides this
  default; a functional or architectural change still requires clarification.
- Announce the selected delivery map and rationale before coding, but do not
  wait for renewed permission. Record slice names, tasks, dependencies, and
  review benefits in tasks.md; refresh review.md's implementation overview if
  the actual delivery map changes. Delivery-only grouping changes within the
  approved requirements are authorized here and need no new planning interview.
  Do not change requirements, important design decisions, or task completion
  criteria under the guise of reorganizing PRs.
- If a planned boundary is technically unsafe, conflicts with the agreed scope,
  or cannot be delivered without unauthorized history rewriting, stop and explain
  the concrete blocker rather than silently substituting one large PR. No
  clarification is needed merely to create the authorized stack branches/PRs.

### Stack topology and review hygiene

- Reuse existing matching branches/worktrees/PRs for each slice. Use descriptive
  stable names such as `feature/<change-id>/02-<slice>` for new slice branches.
  Normally reuse the planner's feature branch and draft PR for the first slice;
  do not keep an additional cumulative implementation PR duplicating the stack.
  If the existing PR has a different purpose or already contains mixed-slice
  implementation, inspect it first. Do not rewrite published history or discard
  work to retrofit a stack; report that migration constraint and ask only for
  the specific history-changing action if one is necessary.
- The first slice targets the confirmed integration base (normally main).
  Each dependent branch starts from its actual predecessor's tip, and its PR
  targets that predecessor's branch, not main, so the diff contains only the
  slice's incremental work. Independent slices may target their common base;
  for multiple dependencies, record the graph and choose a base that includes
  the required work without hiding any dependency. Stop on conflicting bases
  rather than inventing a dependency or merging unrelated work.
- Verify each slice in the tree that includes its prerequisites. Keep it
  coherent and buildable/testable; do not require independently deployable
  functionality. A deployment-prerequisite slice does not itself authorize
  deployment, cloud provisioning, secrets changes, merge, or archive.
- Keep new/in-progress slice PRs draft. Mark each completed, verified, pushed
  slice ready independently, without waiting for the whole feature. Leave
  unfinished downstream slices draft; never mark the entire stack ready just
  because its first slice passed.
- Include the change ID, slice purpose, task coverage, base branch, dependency
  PR links, stack order, checks, and remaining scope in each PR description.
  Link the PRs bidirectionally as they become available and link them to the
  session. Maintain one canonical task progress source; do not create competing
  per-branch checklists. Ensure downstream worktrees can read the current plan.
- After parent merges or feedback, inspect actual history before retargeting
  dependent PRs. Do not assume a squash merge preserves ancestry. Ordinary
  authorized pushes and PR-base updates are allowed, but force pushes, history
  rewriting, and merges are not implicitly authorized by stack maintenance.
  Report any synchronization blocker instead of creating duplicate PRs.

## 2. Implement in dependency order

The coordinator dispatches one fresh worker at a time using the role and
handoff contract above. The worker executes this section only for its assigned
slice, followed by verification/publication and a compact handoff, then stops.

Follow the approved task ordering and the PR-stack preflight delivery map.
Explicit PR slices require actual separate branches and PRs, not just commits.
Honor review-oriented boundaries even when a slice adds no standalone feature:
for example, keep a preparatory refactor or mechanical rename separate from the
behavior change it enables. Do not collapse approved slices just because one
has no new user-visible functionality. Keep each slice coherent and verifiable,
with its applicable build/tests passing. Delivery-only refinements may add
reviewable slices autonomously; collapsing an explicitly planned stack is not
the default. Handle unsafe boundaries using the preflight blocker rule.

For each task:

1. Read the relevant behavior contract and verification criteria.
2. For observable behavior changes, add or update the focused automated test
   first. Run it and confirm it fails for the expected missing behavior (RED),
   not merely a broken environment or syntax error.
3. Implement the smallest scoped change, rerun the test to pass (GREEN), then
   refactor while keeping tests green. If a harness is missing and the approved
   plan includes adding one, add the minimal one. Otherwise surface the missing
   prerequisite instead of silently expanding scope.
4. Run the task's specified verification, the project verification commands
   listed in `AGENTS.md`, and relevant regression checks. Include
   accessibility/responsive checks when required by the specification.
5. Mark a task complete only when its full specified behavior is implemented and
   its verification passes. Never mark partial, deferred, or unverified work done.

Pure documentation, tooling, or configuration work may follow the repository's
documented testing exception; validate it appropriately and explain why
behavior tests do not apply. Never weaken requirements, remove tests, or skip
checks just to obtain a passing result.

If implementation exposes a requirement change, significant design change,
scope expansion, or an ambiguity affecting behavior, stop and ask. Small local
implementation details within the approved plan may be decided autonomously.
Do not silently narrow or defer specified behavior. Planning revisions go
through `plan`, including refreshing and embedding the revised review.
Task-checkbox updates alone do not require rewriting or printing review.md.

## 3. Verify, commit, and push scoped slices

Before committing or pushing a completed slice:

- Review the diff against the requirements, acceptance criteria, and tasks.
  Ensure each observable behavior has meaningful passing automated coverage.
- Run focused tests and the relevant regression checks, plus every project
  verification command listed in the `Project verification commands` section of
  `AGENTS.md`. Report command outcomes accurately; never claim a check passed
  when it was skipped, blocked, or only partially run.
- Inspect `git diff --check`, working-tree changes, and the staged diff. Recheck
  the branch and upstream before writing Git history or pushing; another
  session may have changed the checkout since the initial inspection.
- Stage only the owned, scoped files/hunks, including corresponding completed
  task-checkbox updates. Use conventional commit messages and logical commits.
- Commit and push successful, verified work after the initial completed slice
  and subsequent fixes or follow-up implementation iterations. Do not leave
  finalized changes uncommitted/unpublished without reporting a blocker; do
  not create empty commits when nothing changed. Push to the feature branch's
  upstream, creating the remote branch and setting its upstream automatically
  when needed under the remote-selection rules above.

For a failed check or environment blocker, attempt only safe, in-scope fixes.
If it remains blocked, stop and report the failure. Do not claim completion or
commit/push the blocked slice as completed work. Do not modify dependency pins,
unrelated configuration, or Git settings just to bypass an environment problem.
Previously verified slices may remain committed/pushed; never undo them silently.

## 4. Report and stop

For a single-PR change, at the end of the first successful implementation iteration, after the selected
work is verified, committed, and pushed, find the feature's existing open PR by
repository, head branch, and confirmed base. Reuse the planner's draft PR and
mark it ready for review (for example, `gh pr ready <number>`). If no PR exists,
create one for this feature branch against its confirmed base and make it ready
for review. Do not create duplicates or target an ambiguous base.
For a stack, apply this lifecycle per slice using its own branch and correct
dependency base. Create and publish each slice's actual PR; do not merely list
future PR names in a cumulative feature PR. An iteration selecting the whole
change continues through its planned slices until complete or blocked.

An iteration means the selected implementation scope for this run, not each
individual task or commit. The first successful iteration may be a coherent
planned slice rather than the whole feature; identify completed and remaining
scope explicitly in the PR description. Readiness is a request for review, not
a claim that all change tasks are complete. Never mark a blocked, failing, or
unverified iteration ready. For an existing PR, keep it draft while implementation
or fixes are in progress, then return it to ready after a successful finalized
iteration, including later fixes. Update the description with scope and actual
check results, preserving unrelated human-authored content. Do not merge or
archive. Report PR operation failures separately from commit/push success, and
link the PR to the session when session-linking is available.

Summarize in the user's language:

- Selected change, branch and worktree path, work completed, and overall task progress.
- Checks run and their actual outcomes; distinguish failures from checks that
  could not run. Report any manual checks still needed.
- Commits created, whether push succeeded, and its destination.
- Every PR URL, base/dependency, and whether it is draft or ready for review;
  distinguish a real PR stack from a list of commits.
- Remaining work, blockers, or decisions requiring the user.

Do not embed the full review.md after routine implementation; focus on results
and verification. Do not merge, archive, open additional PRs outside the selected
feature, or begin a new feature. Stop when the selected work is complete or blocked.
