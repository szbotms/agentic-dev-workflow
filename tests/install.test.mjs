import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKILL_DIR = path.join(REPO_ROOT, "skills", "install-dev-workflow");
const SCRIPT = path.join(SKILL_DIR, "scripts", "install.mjs");

function createRepo(t, files = {}) {
  const directory = mkdtempSync(path.join(os.tmpdir(), "agentic-dev-workflow-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const git = spawnSync("git", ["init", "-q", directory], { encoding: "utf8" });
  assert.equal(git.status, 0, git.stderr);
  for (const [relativePath, content] of Object.entries(files)) {
    const absolutePath = path.join(directory, relativePath);
    mkdirSync(path.dirname(absolutePath), { recursive: true });
    writeFileSync(absolutePath, content);
  }
  return directory;
}

function run(command, target, extraArgs = []) {
  const result = spawnSync(
    process.execPath,
    [SCRIPT, command, "--target", target, "--json", ...extraArgs],
    { encoding: "utf8" },
  );
  let json = null;
  try {
    json = JSON.parse(result.stdout);
  } catch {
    // Leave json null so callers can include stdout in assertion messages.
  }
  return { ...result, json };
}

function assertInstalledFiles(target) {
  const expectedFiles = [
    ".opencode/skills/plan/SKILL.md",
    ".opencode/skills/implement/SKILL.md",
    ".opencode/commands/plan.md",
    ".opencode/commands/implement.md",
    "openspec/schemas/review-driven/schema.yaml",
    "openspec/schemas/review-driven/templates/proposal.md",
    "openspec/schemas/review-driven/templates/spec.md",
    "openspec/schemas/review-driven/templates/design.md",
    "openspec/schemas/review-driven/templates/tasks.md",
    "openspec/schemas/review-driven/templates/review.md",
    "openspec/review-template/README.md",
    "docs/testing-readability.md",
    ".opencode/workflow/manifest.json",
  ];
  for (const relativePath of expectedFiles) {
    assert.ok(
      existsSync(path.join(target, relativePath)),
      `Expected installed file: ${relativePath}`,
    );
  }
}

test("check detects pnpm verification commands without modifying the target", (t) => {
  const target = createRepo(t, {
    "package.json": JSON.stringify(
      {
        packageManager: "pnpm@12.4.1",
        scripts: {
          test: "pnpm --dir functions test",
          "test:rules": "firebase emulators:exec",
          typecheck: "tsc --noEmit",
          build: "astro build",
          dev: "astro dev",
        },
      },
      null,
      2,
    ),
    "pnpm-lock.yaml": "lockfileVersion: '9.0'\n",
  });

  const result = run("check", target);
  assert.equal(result.status, 0, result.stderr);
  assert.ok(result.json, `Expected JSON output: ${result.stdout}`);
  assert.equal(result.json.isGitRepository, true);
  assert.equal(result.json.verification.packageManager, "pnpm");
  assert.deepEqual(result.json.verification.detectedCommands, [
    { label: "Tests", command: "pnpm test" },
    { label: "Tests (test:rules)", command: "pnpm run test:rules" },
    { label: "Typecheck", command: "pnpm run typecheck" },
    { label: "Build", command: "pnpm run build" },
  ]);
  assert.equal(result.json.counts.install > 0, true);
  assert.equal(existsSync(path.join(target, ".opencode")), false);
  assert.equal(existsSync(path.join(target, "AGENTS.md")), false);
  assert.equal(existsSync(path.join(target, "openspec")), false);
});

test("apply installs managed files, merges AGENTS.md, and is idempotent", (t) => {
  const target = createRepo(t, {
    "AGENTS.md": "# Example Project\n\nExisting project rule.\n",
    "package.json": JSON.stringify(
      {
        packageManager: "pnpm@12.4.1",
        scripts: {
          test: "node --test",
          typecheck: "tsc --noEmit",
          build: "pnpm build",
        },
      },
      null,
      2,
    ),
  });

  const first = run("apply", target);
  assert.equal(first.status, 0, first.stderr);
  assert.ok(first.json?.ok, first.stdout);
  assertInstalledFiles(target);

  const agents = readFileSync(path.join(target, "AGENTS.md"), "utf8");
  assert.match(agents, /^# Example Project/m);
  assert.match(agents, /Existing project rule\./);
  assert.match(agents, /<!-- BEGIN agentic-dev-workflow:instructions v1\.0\.0 -->/);
  assert.match(agents, /<!-- BEGIN agentic-dev-workflow:verification -->/);
  assert.match(agents, /\*\*Tests:\*\* `pnpm test`/);
  assert.match(agents, /\*\*Typecheck:\*\* `pnpm run typecheck`/);
  assert.match(agents, /\*\*Build:\*\* `pnpm run build`/);

  const second = run("apply", target);
  assert.equal(second.status, 0, second.stderr);
  assert.ok(second.json?.ok, second.stdout);
  assert.deepEqual(second.json.actions, []);
  assert.equal(second.json.agents.verificationBlock, "preserved");

  const agentsAfter = readFileSync(path.join(target, "AGENTS.md"), "utf8");
  assert.equal(agentsAfter, agents);
  assert.equal(
    (agentsAfter.match(/BEGIN agentic-dev-workflow:verification/g) ?? []).length,
    1,
  );

  const check = run("check", target);
  assert.equal(check.status, 0, check.stderr);
  assert.equal(check.json.counts.conflict, 0);
  assert.equal(check.json.counts.install, 0);
  assert.equal(check.json.counts.update, 0);
  assert.equal(check.json.counts["up-to-date"] > 0, true);
  assert.equal(check.json.agents.hasCoreBlock, true);
  assert.equal(check.json.agents.hasVerificationBlock, true);
});

test("apply refuses conflicting managed files unless --force is given", (t) => {
  const conflictPath = ".opencode/skills/plan/SKILL.md";
  const target = createRepo(t, {
    [conflictPath]: "local customized plan skill\n",
  });

  const refused = run("apply", target);
  assert.equal(refused.status, 2, refused.stderr);
  assert.equal(refused.json?.ok, false);
  assert.deepEqual(refused.json.conflicts, [conflictPath]);
  assert.equal(
    readFileSync(path.join(target, conflictPath), "utf8"),
    "local customized plan skill\n",
  );
  assert.equal(existsSync(path.join(target, "AGENTS.md")), false);
  assert.equal(existsSync(path.join(target, ".opencode/workflow/manifest.json")), false);

  const forced = run("apply", target, [
    "--force",
    "--verification",
    "Tests=make test",
    "--verification",
    "Lint=make lint",
  ]);
  assert.equal(forced.status, 0, forced.stderr);
  assert.ok(forced.json?.ok, forced.stdout);
  assert.equal(
    readFileSync(path.join(target, conflictPath), "utf8"),
    readFileSync(path.join(SKILL_DIR, "assets", "opencode", "skills", "plan", "SKILL.md"), "utf8"),
  );
  const agents = readFileSync(path.join(target, "AGENTS.md"), "utf8");
  assert.match(agents, /\*\*Tests:\*\* `make test`/);
  assert.match(agents, /\*\*Lint:\*\* `make lint`/);
  assert.doesNotMatch(agents, /pnpm/);
});

test("apply preserves an existing verification block and uses a placeholder when no commands exist", (t) => {
  const customBlock = [
    "<!-- BEGIN agentic-dev-workflow:verification -->",
    "## Project verification commands",
    "",
    "- **Custom:** `./scripts/check.sh`",
    "<!-- END agentic-dev-workflow:verification -->",
  ].join("\n");
  const existingTarget = createRepo(t, {
    "AGENTS.md": `# Existing\n\n${customBlock}\n`,
  });

  const preserved = run("apply", existingTarget);
  assert.equal(preserved.status, 0, preserved.stderr);
  assert.equal(preserved.json.agents.verificationBlock, "preserved");
  const preservedAgents = readFileSync(path.join(existingTarget, "AGENTS.md"), "utf8");
  assert.match(preservedAgents, /`\.\/scripts\/check\.sh`/);
  assert.match(preservedAgents, /BEGIN agentic-dev-workflow:instructions/);

  const emptyTarget = createRepo(t);
  const placeholderResult = run("apply", emptyTarget);
  assert.equal(placeholderResult.status, 0, placeholderResult.stderr);
  assert.equal(placeholderResult.json.agents.verificationBlock, "written");
  const placeholderAgents = readFileSync(path.join(emptyTarget, "AGENTS.md"), "utf8");
  assert.match(placeholderAgents, /No verification commands were detected or supplied/);
});

test("apply requires a git repository", (t) => {
  const directory = mkdtempSync(path.join(os.tmpdir(), "agentic-dev-workflow-nogit-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const result = run("apply", directory);
  assert.equal(result.status, 1);
  assert.equal(result.json?.ok, false);
  assert.match(result.json.error, /not a git repository/);
});
