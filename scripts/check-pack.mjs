#!/usr/bin/env node
// Release guard: verify the tarball honors the nested .npmignore rules and
// stays within size ceilings. Runs `npm pack --dry-run --json` and fails on
// any shipped path matching an ignore pattern — the failure mode this guards
// against is ignore rules silently not applying (a root .npmignore is inert
// under a `files` whitelist; generated/ shipped gitignored site content).
import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const MAX_FILES = 210;
const MAX_UNPACKED_BYTES = 1_500_000;

// Hardcoded backstop for the leak this whole thing exists for: stale
// per-site preview modules must never ship, whatever the ignore files say.
export const FORBIDDEN = {
  ignoreFile: "<check-pack>",
  base: "",
  rules: [
    {
      pattern: "preview/generated/",
      regex: /(^|\/)preview\/generated\//,
    },
  ],
};

// Gitignore-pattern → RegExp, relative to the .npmignore's directory.
// Supports the subset this repo uses: `**/` any-depth, `*` within a segment,
// trailing-`/` directory rules. `!` negations are unsupported — a future
// negated pattern will over-report, which fails loud rather than open.
// A non-`/` pattern matching a directory also excludes its contents
// (gitignore semantics): `generated` denies `generated/x.js` too.
export function ignoreToRegex(pattern) {
  const dirOnly = pattern.endsWith("/");
  let p = dirOnly ? pattern.slice(0, -1) : pattern;
  const anchored = !p.startsWith("**/") && p.includes("/");
  if (p.startsWith("**/")) p = p.slice(3);
  let out = "";
  for (let i = 0; i < p.length; i++) {
    const c = p[i];
    if (c === "*") {
      if (p[i + 1] === "*") {
        out += ".*";
        i++;
      } else {
        out += "[^/]*";
      }
    } else if (c === "?") {
      out += "[^/]";
    } else {
      out += c.replace(/[.+^${}()|[\]\\]/g, "\\$&");
    }
  }
  const suffix = dirOnly ? "/" : "($|/)";
  return new RegExp(anchored ? `^${out}${suffix}` : `(^|/)${out}${suffix}`);
}

// Rules = each .npmignore found inside a `files`-whitelisted directory,
// scoped to that directory. Root .npmignore is skipped on purpose — npm
// does not apply it when `files` is present (a warning fires in main()).
export function collectIgnoreRules(root = ".") {
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  const rulesets = [];
  for (const entry of pkg.files || []) {
    const dir = join(root, entry);
    const ignorePath = join(dir, ".npmignore");
    if (!statSync(dir, { throwIfNoEntry: false })?.isDirectory()) continue;
    if (!existsSync(ignorePath)) continue;
    const patterns = readFileSync(ignorePath, "utf8")
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith("#"));
    rulesets.push({
      ignoreFile: `${entry}/.npmignore`,
      base: entry.endsWith("/") ? entry : `${entry}/`,
      rules: patterns.map((pattern) => ({
        pattern,
        regex: ignoreToRegex(pattern),
      })),
    });
  }
  return rulesets;
}

export function findViolations(shippedPaths, rulesets) {
  const violations = [];
  for (const path of shippedPaths) {
    for (const { ignoreFile, base, rules } of rulesets) {
      if (!path.startsWith(base)) continue;
      const rel = path.slice(base.length);
      for (const { pattern, regex } of rules) {
        if (regex.test(rel)) {
          violations.push({ path, ignoreFile, pattern });
        }
      }
    }
  }
  return violations;
}

function isMainModule() {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return import.meta.url === pathToFileURL(realpathSync(entry)).href;
  } catch {
    return false;
  }
}

export function main(root = ".") {
  const npm = process.platform === "win32" ? "npm.cmd" : "npm";
  const res = spawnSync(npm, ["pack", "--dry-run", "--json"], {
    cwd: root,
    encoding: "utf8",
  });
  if (res.error || res.status !== 0) {
    console.error("pack:check — npm pack failed:", res.error || res.stderr);
    process.exitCode = 1;
    return;
  }
  const [pack] = JSON.parse(res.stdout);
  const shipped = pack.files.map((f) => f.path);

  const violations = findViolations(shipped, [
    FORBIDDEN,
    ...collectIgnoreRules(root),
  ]);
  const problems = violations.map(
    ({ path, ignoreFile, pattern }) =>
      `${path}  (ignored by ${ignoreFile}: ${pattern})`,
  );
  if (shipped.length > MAX_FILES) {
    problems.push(`file count ${shipped.length} > ${MAX_FILES}`);
  }
  if (pack.unpackedSize > MAX_UNPACKED_BYTES) {
    problems.push(
      `unpacked size ${(pack.unpackedSize / 1024).toFixed(0)}KB > ${MAX_UNPACKED_BYTES / 1024}KB`,
    );
  }
  if (existsSync(join(root, ".npmignore"))) {
    console.warn(
      "pack:check — warning: root .npmignore is inert under `files`; " +
        "move rules into <whitelisted-dir>/.npmignore",
    );
  }

  console.log(
    `pack:check — ${pack.entryCount} files, ` +
      `${(pack.size / 1024).toFixed(1)}KB packed, ` +
      `${(pack.unpackedSize / 1024).toFixed(1)}KB unpacked`,
  );
  if (problems.length) {
    console.error("pack:check — violations:\n" + problems.join("\n"));
    process.exitCode = 1;
  }
}

if (isMainModule()) {
  main();
}
