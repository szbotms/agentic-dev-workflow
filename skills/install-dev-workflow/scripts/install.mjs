#!/usr/bin/env node

import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = path.resolve(SCRIPT_DIR, "..");
const ASSETS_DIR = path.join(SKILL_ROOT, "assets");
const WORKFLOW_META = JSON.parse(
  readFileSync(path.join(ASSETS_DIR, "workflow.json"), "utf8"),
);
const WORKFLOW_VERSION = WORKFLOW_META.version;
const MANIFEST_REL = ".opencode/workflow/manifest.json";

const CORE_BEGIN =
  "<!-- BEGIN agentic-dev-workflow:instructions v" + WORKFLOW_VERSION + " -->";
const CORE_END = "<!-- END agentic-dev-workflow:instructions -->";
const VERIFY_BEGIN = "<!-- BEGIN agentic-dev-workflow:verification -->";
const VERIFY_END = "<!-- END agentic-dev-workflow:verification -->";

const CORE_BLOCK_RE =
  /<!-- BEGIN agentic-dev-workflow:instructions(?: v[^\s>]*)? -->[\s\S]*?<!-- END agentic-dev-workflow:instructions -->/;
const VERIFY_BLOCK_RE =
  /<!-- BEGIN agentic-dev-workflow:verification -->[\s\S]*?<!-- END agentic-dev-workflow:verification -->/;

function usage() {
  console.log(`Usage:
  node scripts/install.mjs check [--target <dir>] [--json]
  node scripts/install.mjs apply [--target <dir>] [--json]
      [--verification "Label=command"]... [--force]

Commands:
  check   Inspect the target repository and report dependencies, detected
          verification commands, conflicts, and planned file changes. Read-only.
  apply   Install or update the workflow files, merge managed AGENTS.md blocks,
          and write the manifest.

Options:
  --target <dir>       Repository root to inspect or modify (default: cwd).
  --verification       Explicit verification command; repeatable. Use
                       "Label=command" to set a label. Implies replacing the
                       managed Project verification commands block on apply.
  --force              Overwrite conflicting managed files without stopping.
  --json               Print machine-readable JSON instead of text.
  -h, --help           Show this help.`);
}

function parseArgs(argv) {
  const args = argv.slice(2);
  const options = {
    command: "check",
    target: process.cwd(),
    verification: [],
    force: false,
    json: false,
    help: false,
  };
  if (args.length === 0) {
    return options;
  }
  if (args[0] === "-h" || args[0] === "--help" || args[0] === "help") {
    options.help = true;
    return options;
  }
  if (!["check", "apply"].includes(args[0])) {
    throw new Error(`Unknown command: ${args[0]}`);
  }
  options.command = args[0];
  for (let index = 1; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--target") {
      const value = args[++index];
      if (!value) throw new Error("--target requires a directory");
      options.target = value;
    } else if (arg.startsWith("--target=")) {
      options.target = arg.slice("--target=".length);
    } else if (arg === "--verification") {
      const value = args[++index];
      if (!value) throw new Error("--verification requires a value");
      options.verification.push(value);
    } else if (arg.startsWith("--verification=")) {
      options.verification.push(arg.slice("--verification=".length));
    } else if (arg === "--force") {
      options.force = true;
    } else if (arg === "--json") {
      options.json = true;
    } else if (arg === "-h" || arg === "--help") {
      options.help = true;
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }
  return options;
}

function sha256(content) {
  return createHash("sha256").update(content).digest("hex");
}

function toPosix(relativePath) {
  return relativePath.split(path.sep).join("/");
}

function listFiles(root) {
  const result = [];
  function visit(directory) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const full = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        visit(full);
      } else if (entry.isFile()) {
        result.push(full);
      }
    }
  }
  visit(root);
  return result.sort();
}

function managedFiles() {
  const groups = [
    ["opencode", ".opencode"],
    ["openspec", "openspec"],
    ["docs", "docs"],
  ];
  const files = [];
  for (const [assetGroup, targetGroup] of groups) {
    const groupRoot = path.join(ASSETS_DIR, assetGroup);
    if (!existsSync(groupRoot)) continue;
    for (const source of listFiles(groupRoot)) {
      const relativeToGroup = toPosix(path.relative(groupRoot, source));
      files.push({
        source,
        relativePath: toPosix(path.join(targetGroup, relativeToGroup)),
      });
    }
  }
  return files;
}

function readTextIfExists(file) {
  return existsSync(file) ? readFileSync(file, "utf8") : null;
}

function readManifest(target) {
  const manifestPath = path.join(target, MANIFEST_REL);
  const raw = readTextIfExists(manifestPath);
  if (raw === null) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && parsed.files) {
      return parsed;
    }
  } catch {
    // Treat malformed manifests as absent; conflicts will still be reported.
  }
  return null;
}

function commandVersion(command, args) {
  const result = spawnSync(command, args, { encoding: "utf8" });
  if (result.error) {
    if (result.error.code === "ENOENT") {
      return { installed: false, version: null, detail: "not found on PATH" };
    }
    return { installed: false, version: null, detail: result.error.message };
  }
  if (result.status !== 0) {
    return {
      installed: false,
      version: null,
      detail:
        (result.stderr || result.stdout || `exit ${result.status}`).trim(),
    };
  }
  return {
    installed: true,
    version: (result.stdout || "").trim(),
    detail: null,
  };
}

function isGitRepository(target) {
  const result = spawnSync(
    "git",
    ["-C", target, "rev-parse", "--is-inside-work-tree"],
    { encoding: "utf8" },
  );
  return result.status === 0 && result.stdout.trim() === "true";
}

function checkOpenspecProject(target) {
  const configPath = path.join(target, "openspec", "config.yaml");
  const expectedSkills = [
    "openspec-apply-change",
    "openspec-archive-change",
    "openspec-explore",
    "openspec-propose",
    "openspec-sync-specs",
    "openspec-update-change",
  ];
  const expectedCommands = [
    "opsx-apply.md",
    "opsx-archive.md",
    "opsx-explore.md",
    "opsx-propose.md",
    "opsx-sync.md",
    "opsx-update.md",
  ];
  const missingSkills = expectedSkills.filter(
    (name) =>
      !existsSync(path.join(target, ".opencode", "skills", name, "SKILL.md")),
  );
  const missingCommands = expectedCommands.filter(
    (name) =>
      !existsSync(path.join(target, ".opencode", "commands", name)),
  );
  return {
    configExists: existsSync(configPath),
    missingSkills,
    missingCommands,
    initialized:
      existsSync(configPath) &&
      missingSkills.length === 0 &&
      missingCommands.length === 0,
  };
}

function checkGrilling(target) {
  const home = os.homedir();
  const candidates = [
    path.join(target, ".opencode", "skills", "grilling", "SKILL.md"),
    path.join(target, ".agents", "skills", "grilling", "SKILL.md"),
    path.join(home, ".config", "opencode", "skills", "grilling", "SKILL.md"),
    path.join(home, ".agents", "skills", "grilling", "SKILL.md"),
  ];
  const found = candidates.filter((candidate) => existsSync(candidate));
  return {
    installed: found.length > 0,
    locations: found,
  };
}

function detectPackageManager(target) {
  const packageJsonPath = path.join(target, "package.json");
  if (!existsSync(packageJsonPath)) return null;
  let pkg;
  try {
    pkg = JSON.parse(readFileSync(packageJsonPath, "utf8"));
  } catch {
    return { manager: "unknown", scripts: [], error: "Invalid package.json" };
  }
  const scripts =
    pkg && pkg.scripts && typeof pkg.scripts === "object"
      ? Object.keys(pkg.scripts)
      : [];
  let manager = "npm";
  if (typeof pkg.packageManager === "string") {
    if (pkg.packageManager.startsWith("pnpm")) manager = "pnpm";
    else if (pkg.packageManager.startsWith("yarn")) manager = "yarn";
    else if (pkg.packageManager.startsWith("bun")) manager = "bun";
    else if (pkg.packageManager.startsWith("npm")) manager = "npm";
  } else if (existsSync(path.join(target, "pnpm-lock.yaml"))) {
    manager = "pnpm";
  } else if (existsSync(path.join(target, "yarn.lock"))) {
    manager = "yarn";
  } else if (
    existsSync(path.join(target, "bun.lock")) ||
    existsSync(path.join(target, "bun.lockb"))
  ) {
    manager = "bun";
  } else if (existsSync(path.join(target, "package-lock.json"))) {
    manager = "npm";
  }
  return { manager, scripts };
}

function scriptCommand(manager, scriptName) {
  if (manager === "npm") {
    return scriptName === "test" ? "npm test" : `npm run ${scriptName}`;
  }
  if (manager === "pnpm") {
    return scriptName === "test" ? "pnpm test" : `pnpm run ${scriptName}`;
  }
  if (manager === "yarn") {
    return `yarn ${scriptName}`;
  }
  return `bun run ${scriptName}`;
}

function detectVerificationCommands(target) {
  const packageInfo = detectPackageManager(target);
  if (!packageInfo) {
    return { packageManager: null, availableScripts: [], commands: [] };
  }
  if (packageInfo.error) {
    return {
      packageManager: packageInfo.manager,
      availableScripts: [],
      commands: [],
    };
  }
  const scripts = packageInfo.scripts;
  const manager = packageInfo.manager;
  const commands = [];
  const seen = new Set();
  const add = (label, scriptName) => {
    const command = scriptCommand(manager, scriptName);
    if (seen.has(command)) return;
    seen.add(command);
    commands.push({ label, command });
  };
  if (scripts.includes("test")) add("Tests", "test");
  for (const name of scripts.filter((script) => script.startsWith("test:"))) {
    add(`Tests (${name})`, name);
  }
  if (scripts.includes("typecheck")) add("Typecheck", "typecheck");
  else if (scripts.includes("type-check")) add("Typecheck", "type-check");
  if (scripts.includes("build")) add("Build", "build");
  if (scripts.includes("lint")) add("Lint", "lint");
  if (scripts.includes("check")) add("Check", "check");
  if (scripts.includes("verify")) add("Verify", "verify");
  return {
    packageManager: manager,
    availableScripts: scripts,
    commands,
  };
}

function parseExplicitVerification(values) {
  return values.map((raw) => {
    const separator = raw.indexOf("=");
    if (separator > 0) {
      return {
        label: raw.slice(0, separator).trim(),
        command: raw.slice(separator + 1).trim(),
      };
    }
    return { label: "", command: raw.trim() };
  });
}

function extractBlock(text, regex) {
  const match = text.match(regex);
  return match ? match[0] : null;
}

function computeManagedPlan(target, manifest) {
  return managedFiles().map(({ source, relativePath }) => {
    const assetContent = readFileSync(source);
    const assetHash = sha256(assetContent);
    const destination = path.join(target, relativePath);
    if (!existsSync(destination)) {
      return {
        relativePath,
        action: "install",
        assetHash,
        source,
        destination,
      };
    }
    const currentContent = readFileSync(destination);
    if (sha256(currentContent) === assetHash) {
      return {
        relativePath,
        action: "up-to-date",
        assetHash,
        source,
        destination,
      };
    }
    const previousHash = manifest?.files?.[relativePath];
    if (previousHash && sha256(currentContent) === previousHash) {
      return {
        relativePath,
        action: "update",
        assetHash,
        source,
        destination,
      };
    }
    return {
      relativePath,
      action: "conflict",
      assetHash,
      source,
      destination,
    };
  });
}

function buildCoreBlock() {
  const fragment = readFileSync(
    path.join(ASSETS_DIR, "agents", "AGENTS.workflow.md"),
    "utf8",
  ).trimEnd();
  return `${CORE_BEGIN}\n${fragment}\n${CORE_END}`;
}

function renderVerificationBlock(commands) {
  const lines = [
    VERIFY_BEGIN,
    "## Project verification commands",
    "",
    "Run these commands from the repository root during task verification and before finalizing any slice:",
    "",
  ];
  if (commands.length === 0) {
    lines.push(
      "- No verification commands were detected or supplied. Update this section with the project's real commands before relying on it.",
    );
  } else {
    for (const { label, command } of commands) {
      if (label) {
        lines.push(`- **${label}:** \`${command}\``);
      } else {
        lines.push(`- \`${command}\``);
      }
    }
  }
  lines.push(VERIFY_END);
  return lines.join("\n");
}

function mergeAgentsText(existing, coreBlock, verificationBlock, replaceVerification) {
  let text = existing;
  let created = false;
  if (text === null) {
    text = "# AGENTS.md\n";
    created = true;
  }
  const currentCore = extractBlock(text, CORE_BLOCK_RE);
  if (currentCore) {
    text = text.replace(CORE_BLOCK_RE, coreBlock);
  } else {
    if (text.length > 0 && !text.endsWith("\n")) text += "\n";
    if (text.length > 0) text += "\n";
    text += `${coreBlock}\n`;
  }

  const currentVerification = extractBlock(text, VERIFY_BLOCK_RE);
  if (currentVerification) {
    if (replaceVerification) {
      text = text.replace(VERIFY_BLOCK_RE, verificationBlock);
    }
  } else {
    if (!text.endsWith("\n")) text += "\n";
    text += `\n${verificationBlock}\n`;
  }
  if (!text.endsWith("\n")) text += "\n";
  return { text, created };
}

function buildCheckReport(target) {
  const manifest = readManifest(target);
  const openspec = commandVersion("openspec", ["--version"]);
  const npx = commandVersion("npx", ["--version"]);
  const openspecProject = checkOpenspecProject(target);
  const grilling = checkGrilling(target);
  const detection = detectVerificationCommands(target);
  const managed = computeManagedPlan(target, manifest);
  const agentsPath = path.join(target, "AGENTS.md");
  const agentsText = readTextIfExists(agentsPath);
  const hasVerificationBlock = Boolean(
    agentsText && extractBlock(agentsText, VERIFY_BLOCK_RE),
  );
  return {
    workflow: {
      name: WORKFLOW_META.name,
      version: WORKFLOW_VERSION,
      testedOpenspecVersion: WORKFLOW_META.testedOpenspecVersion,
    },
    target,
    isGitRepository: isGitRepository(target),
    dependencies: {
      openspecCli: openspec,
      npx,
      openspecProject,
      grilling,
    },
    verification: {
      packageManager: detection.packageManager,
      availableScripts: detection.availableScripts,
      detectedCommands: detection.commands,
      hasVerificationBlock,
    },
    agents: {
      exists: agentsText !== null,
      hasCoreBlock: Boolean(agentsText && extractBlock(agentsText, CORE_BLOCK_RE)),
      hasVerificationBlock,
    },
    manifest: manifest
      ? { version: manifest.version ?? null, present: true }
      : { version: null, present: false },
    files: managed.map(({ relativePath, action, assetHash }) => ({
      relativePath,
      action,
      assetHash,
    })),
    conflicts: managed
      .filter((entry) => entry.action === "conflict")
      .map((entry) => entry.relativePath),
    counts: {
      install: managed.filter((entry) => entry.action === "install").length,
      update: managed.filter((entry) => entry.action === "update").length,
      "up-to-date": managed.filter((entry) => entry.action === "up-to-date")
        .length,
      conflict: managed.filter((entry) => entry.action === "conflict").length,
    },
  };
}

function printCheckText(report) {
  console.log(`${report.workflow.name} ${report.workflow.version}`);
  console.log(`Target: ${report.target}`);
  console.log(
    `Git repository: ${report.isGitRepository ? "yes" : "no (apply requires a git repository)"}`,
  );
  console.log("\nDependencies:");
  console.log(
    `  OpenSpec CLI: ${
      report.dependencies.openspecCli.installed
        ? report.dependencies.openspecCli.version
        : `missing (${report.dependencies.openspecCli.detail})`
    }`,
  );
  const project = report.dependencies.openspecProject;
  console.log(
    `  OpenSpec project: ${
      project.initialized
        ? "initialized"
        : [
            !project.configExists ? "openspec/config.yaml missing" : null,
            project.missingSkills.length
              ? `${project.missingSkills.length} skill(s) missing`
              : null,
            project.missingCommands.length
              ? `${project.missingCommands.length} command(s) missing`
              : null,
          ]
            .filter(Boolean)
            .join("; ")
    }`,
  );
  console.log(
    `  Grilling: ${
      report.dependencies.grilling.installed
        ? report.dependencies.grilling.locations.join(", ")
        : "missing (install from mattpocock/skills)"
    }`,
  );
  console.log("\nVerification:");
  if (report.verification.detectedCommands.length === 0) {
    console.log(
      `  No verification commands detected${
        report.verification.packageManager
          ? ` (package manager: ${report.verification.packageManager})`
          : ""
      }. Ask the user or supply --verification values.`,
    );
  } else {
    console.log(
      `  Package manager: ${report.verification.packageManager}; existing verification block: ${
        report.verification.hasVerificationBlock ? "yes" : "no"
      }`,
    );
    for (const { label, command } of report.verification.detectedCommands) {
      console.log(`  - ${label ? `${label}: ` : ""}${command}`);
    }
  }
  if (report.verification.availableScripts.length > 0) {
    console.log(
      `  Available package scripts: ${report.verification.availableScripts.join(", ")}`,
    );
  }
  console.log("\nManaged files:");
  console.log(
    `  install: ${report.counts.install}, update: ${report.counts.update}, up-to-date: ${report.counts["up-to-date"]}, conflict: ${report.counts.conflict}`,
  );
  if (report.conflicts.length > 0) {
    console.log("Conflicts (review before using --force):");
    for (const conflict of report.conflicts) {
      console.log(`  - ${conflict}`);
    }
  }
  console.log(
    `AGENTS.md: ${
      report.agents.exists
        ? `exists (core block: ${report.agents.hasCoreBlock ? "yes" : "no"}, verification block: ${report.agents.hasVerificationBlock ? "yes" : "no"})`
        : "missing (will be created)"
    }`,
  );
  console.log(
    `Manifest: ${
      report.manifest.present
        ? `.opencode/workflow/manifest.json (workflow ${report.manifest.version})`
        : "not installed yet"
    }`,
  );
}

function apply(target, options) {
  if (!isGitRepository(target)) {
    throw new Error(
      `Target is not a git repository: ${target}. Initialize or clone the repository first.`,
    );
  }
  const manifest = readManifest(target);
  const managed = computeManagedPlan(target, manifest);
  const conflicts = managed.filter((entry) => entry.action === "conflict");
  if (conflicts.length > 0 && !options.force) {
    const message = [
      "Refusing to overwrite conflicting managed files:",
      ...conflicts.map((entry) => `  - ${entry.relativePath}`),
      "Review the differences with the user, then rerun with --force to overwrite.",
    ].join("\n");
    const error = new Error(message);
    error.exitCode = 2;
    error.conflicts = conflicts.map((entry) => entry.relativePath);
    throw error;
  }

  const actions = [];
  for (const entry of managed) {
    if (entry.action === "up-to-date") continue;
    mkdirSync(path.dirname(entry.destination), { recursive: true });
    const content = readFileSync(entry.source);
    writeFileSync(entry.destination, content);
    actions.push({
      relativePath: entry.relativePath,
      action: entry.action === "conflict" ? "forced-overwrite" : entry.action,
    });
  }

  const agentsPath = path.join(target, "AGENTS.md");
  const existingAgents = readTextIfExists(agentsPath);
  const explicitCommands = parseExplicitVerification(options.verification);
  const replaceVerification = explicitCommands.length > 0;
  const commandsForNewBlock =
    explicitCommands.length > 0
      ? explicitCommands
      : detectVerificationCommands(target).commands;
  const verificationBlock = renderVerificationBlock(commandsForNewBlock);
  const coreBlock = buildCoreBlock();
  const merged = mergeAgentsText(
    existingAgents,
    coreBlock,
    verificationBlock,
    replaceVerification,
  );
  writeFileSync(agentsPath, merged.text);

  const newManifest = {
    schemaVersion: 1,
    workflow: WORKFLOW_META.name,
    version: WORKFLOW_VERSION,
    files: Object.fromEntries(
      managed
        .map((entry) => {
          const content = readFileSync(entry.source);
          return [entry.relativePath, sha256(content)];
        })
        .sort(([a], [b]) => a.localeCompare(b)),
    ),
  };
  const manifestPath = path.join(target, MANIFEST_REL);
  mkdirSync(path.dirname(manifestPath), { recursive: true });
  writeFileSync(manifestPath, `${JSON.stringify(newManifest, null, 2)}\n`);

  const preservedVerification =
    Boolean(existingAgents && extractBlock(existingAgents, VERIFY_BLOCK_RE)) &&
    explicitCommands.length === 0;
  return {
    ok: true,
    target,
    workflowVersion: WORKFLOW_VERSION,
    actions,
    agents: {
      created: merged.created,
      updated: true,
      verificationBlock: preservedVerification ? "preserved" : "written",
      verificationCommands: preservedVerification
        ? "(existing block preserved)"
        : commandsForNewBlock,
    },
    manifest: MANIFEST_REL,
    conflictOverride: conflicts.map((entry) => entry.relativePath),
  };
}

function main() {
  let options;
  try {
    options = parseArgs(process.argv);
  } catch (error) {
    console.error(error.message);
    usage();
    process.exit(1);
  }
  if (options.help) {
    usage();
    return;
  }
  const target = path.resolve(options.target);
  if (!existsSync(target) || !statSync(target).isDirectory()) {
    console.error(`Target directory does not exist: ${target}`);
    process.exit(1);
  }
  if (options.command === "check") {
    const report = buildCheckReport(target);
    if (options.json) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      printCheckText(report);
    }
    return;
  }
  try {
    const result = apply(target, options);
    if (options.json) {
      console.log(JSON.stringify(result, null, 2));
    } else {
      console.log(`Installed ${WORKFLOW_META.name} ${WORKFLOW_VERSION} in ${target}`);
      for (const action of result.actions) {
        console.log(`  ${action.action}: ${action.relativePath}`);
      }
      console.log(
        `  AGENTS.md: ${result.agents.created ? "created" : "merged"}; verification block ${result.agents.verificationBlock}`,
      );
      if (Array.isArray(result.agents.verificationCommands)) {
        for (const item of result.agents.verificationCommands) {
          console.log(`    - ${item.label ? `${item.label}: ` : ""}${item.command}`);
        }
      }
      console.log(`  Manifest: ${result.manifest}`);
      if (result.conflictOverride.length > 0) {
        console.log(
          `  Overwrote conflicts: ${result.conflictOverride.join(", ")}`,
        );
      }
    }
  } catch (error) {
    if (options.json) {
      console.log(
        JSON.stringify(
          {
            ok: false,
            error: error.message,
            conflicts: error.conflicts ?? [],
          },
          null,
          2,
        ),
      );
    } else {
      console.error(error.message);
    }
    process.exit(error.exitCode ?? 1);
  }
}

main();
