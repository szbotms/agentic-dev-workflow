---
name: install-dev-workflow
description: Install the interactive OpenSpec plan/implement development workflow into an OpenCode repository, including the review-driven schema, workflow skills, AGENTS.md rules, and project verification commands. Use when the user wants to set up this workflow in a repository.
---

# Install Development Workflow

Install the portable `agentic-dev-workflow` into the current repository (or a
target repository the user names). The installation adds the interactive
`/plan` and `/implement` workflow, the required `review-driven` OpenSpec schema
and templates, `AGENTS.md` rules, and a project-specific verification command
block. It does not modify application code or existing OpenSpec changes.

The skill directory contains:

- `scripts/install.mjs` — deterministic checker and file installer.
- `assets/` — bundled workflow files and `AGENTS.md` fragment.

Set `SKILL_DIR` to the absolute path of the directory containing this
`SKILL.md`. Set `TARGET` to the target repository root (default: current
working directory). Run all commands from the repository root or pass
`--target "$TARGET"`.

Never commit, push, merge, or archive unless the user explicitly asks. Never
overwrite existing conflicting files without showing the conflict and getting
the user's approval.

## 1. Inspect the repository

Run the read-only check first:

```sh
node "$SKILL_DIR/scripts/install.mjs" check --target "$TARGET" --json
```

If the report says the target is not a git repository, stop and ask the user
to initialize or clone the repository, or to provide the correct path.

Read the JSON report and note:

- `dependencies.openspecCli`, `dependencies.openspecProject`
- `dependencies.grilling`
- `verification.detectedCommands`, `verification.availableScripts`,
  `verification.packageManager`, `verification.hasVerificationBlock`
- `files[].action` and `conflicts`
- `agents.exists`, `agents.hasCoreBlock`, `agents.hasVerificationBlock`

## 2. Install missing dependencies

These are dependencies of the workflow, not application dependencies.

### OpenSpec CLI

If `dependencies.openspecCli.installed` is `false`, install the tested version
globally without using `sudo`:

```sh
npm install -g @fission-ai/openspec@1.10.0
```

If npm global installation is unavailable, try the available global package
manager (for example `pnpm add -g @fission-ai/openspec@1.10.0`) and report the
result. Do not silently skip a failed install; the workflow runs `openspec`
commands after setup.

If an OpenSpec CLI is already installed at another version, do not downgrade it
without asking. Continue with the existing CLI and validate the schema at the
end; report any compatibility failure clearly.

### OpenSpec project files

If `dependencies.openspecProject.configExists` is `false`, initialize OpenSpec
for OpenCode in the target repository:

```sh
npx --yes @fission-ai/openspec@1.10.0 init --tools opencode --no-animation "$TARGET"
```

If `openspec/config.yaml` already exists but OpenSpec skills or commands are
missing, refresh the OpenSpec instruction files:

```sh
npx --yes @fission-ai/openspec@1.10.0 update --force "$TARGET"
```

If `openspec` is already on PATH, the equivalent `openspec init --tools
opencode --no-animation "$TARGET"` or `openspec update --force "$TARGET"` is
fine. Preserve existing `openspec/config.yaml` content, specs, and active
changes; do not replace project context with defaults. The installer never
edits existing OpenSpec changes or living specifications.

### Grilling skills

The `plan` skill loads the `grilling` skill. If `dependencies.grilling.installed`
is `false`, install `grill-me` and `grilling` from Matt Pocock's repository.
Default to project-level installation so the target repository is
self-contained:

```sh
npx --yes skills add mattpocock/skills \
  --skill grill-me --skill grilling \
  --agent opencode --project --copy --yes --no-telemetry
```

If the user explicitly prefers a global installation, use `--global` instead of
`--project`. The skills CLI normally installs into `.agents/skills` for
OpenCode and records `skills-lock.json`; keep those files. After installation,
confirm that `grilling/SKILL.md` exists in `.agents/skills`, `.opencode/skills`,
or the global OpenCode/agents skills directory. Report the exact location. If
the install fails, report the error and ask rather than hand-copying files.

## 3. Determine project verification commands

The `/implement` workflow reads the authoritative project-specific verification
steps from the `Project verification commands` section of `AGENTS.md`.

Use `verification.detectedCommands` from the check report as a starting point,
and inspect repository guidance and configuration (for example README,
CONTRIBUTING, CI workflows, Makefile, or nested package manifests) for any
additional verification commands the detector missed.

- If `verification.hasVerificationBlock` is `true` and the user did not ask to
  change it, preserve the existing block. Do not pass `--verification` flags.
- If detection is clear and complete, use the detected commands.
- If no commands are detected, or the repository has multiple plausible
  suites/commands and the intended set is unclear, ask the user which commands
  belong in the verification section. Do not invent commands or infer a
  framework that is not present in the repository.
- When writing explicit commands, pass each as a separate `--verification`
  argument using `Label=command`, for example:

```sh
--verification "Tests=pnpm test"
--verification "Typecheck=pnpm run typecheck"
--verification "Build=pnpm run build"
```

## 4. Resolve conflicts before writing

If `files[].action` contains `conflict`, the target file already exists with
content different from both the bundled workflow file and any previously
recorded manifest hash. Present the conflicting paths to the user and explain
that they may contain local work or another workflow version. Ask whether to
overwrite them with the bundled versions. Only pass `--force` after the user
approves overwriting; otherwise stop without writing.

Do not use `--force` to bypass a conflict silently.

## 5. Apply the workflow

Run apply from the target repository root. Include the confirmed
`--verification` flags when supplying project commands:

```sh
node "$SKILL_DIR/scripts/install.mjs" apply --target "$TARGET" --json \
  [--verification "Label=command"]... [--force]
```

The installer:

- copies the workflow skills, commands, schema, templates, and testing
  readability guide into managed paths;
- merges marked workflow blocks into `AGENTS.md`, preserving existing content
  outside the markers and preserving an existing verification block unless
  explicit `--verification` values were supplied;
- writes `.opencode/workflow/manifest.json` for future checks and updates;
- leaves application code and existing OpenSpec changes untouched.

If the verification section was generated as a placeholder because no commands
were available, tell the user they must fill it in before relying on the
implement workflow.

## 6. Validate and verify

Run these checks in the target repository:

```sh
openspec schema validate review-driven
node "$SKILL_DIR/scripts/install.mjs" check --target "$TARGET" --json
```

Confirm from the final check report:

- `dependencies.openspecCli.installed` is `true`;
- `dependencies.openspecProject.initialized` is `true`;
- `dependencies.grilling.installed` is `true`;
- `counts.conflict` is `0` and the workflow files are installed/up to date;
- `AGENTS.md` contains both managed blocks and real verification commands.

If `openspec schema validate review-driven` fails, report the exact error and do
not claim the workflow is ready. If a dependency could not be installed, report
that blocker separately from the local file installation.

## 7. Report the result

Summarize in the user's language, clearly distinguishing facts:

- workflow version installed;
- files created or updated, and whether `AGENTS.md` was created or merged;
- verification commands written (or the placeholder warning);
- OpenSpec CLI version/status and OpenSpec project initialization status;
- grilling installation scope and location;
- any conflicts overwritten with `--force`, any failed or skipped dependency
  checks, and the schema validation outcome;
- that no commit/push was made unless the user asks.

Finally tell the user they can start using `/plan <feature description>` in a
new or reloaded OpenCode session, and that the detailed workflow lives in
`.opencode/skills/plan/SKILL.md` and `.opencode/skills/implement/SKILL.md`.
