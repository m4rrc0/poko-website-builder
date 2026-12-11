import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ignoreToRegex,
  collectIgnoreRules,
  findViolations,
  FORBIDDEN,
} from "./check-pack.mjs";

test("ignoreToRegex: `**/*.test.js` matches test files at any depth", () => {
  const re = ignoreToRegex("**/*.test.js");
  assert.ok(re.test("x.test.js"));
  assert.ok(re.test("a/b/x.test.js"));
  assert.ok(!re.test("a/b/x.test.js.snap"));
});

test("ignoreToRegex: `**/README.md` matches READMEs under the ignore dir, incl. its root", () => {
  const re = ignoreToRegex("**/README.md");
  assert.ok(re.test("README.md"));
  assert.ok(re.test("plugins/favicons/README.md"));
  assert.ok(!re.test("docs/README.md.bak"));
});

test("ignoreToRegex: trailing-slash dir pattern matches contents", () => {
  const re = ignoreToRegex(
    "config-11ty/plugins/cms-config/preview/generated/",
  );
  assert.ok(
    re.test(
      "config-11ty/plugins/cms-config/preview/generated/x.generated.js",
    ),
  );
  assert.ok(
    !re.test("config-11ty/plugins/cms-config/preview/preview-njk.js"),
  );
});

test("ignoreToRegex: bare filename matches at any depth (gitignore semantics)", () => {
  const re = ignoreToRegex("dev.ts");
  assert.ok(re.test("dev.ts"));
  assert.ok(re.test("sub/dev.ts"));
  assert.ok(!re.test("xdev.ts"));
});

test("ignoreToRegex: bare name also matches dir contents it names", () => {
  const re = ignoreToRegex("generated");
  assert.ok(re.test("x/generated"));
  assert.ok(re.test("x/generated/y.js"));
  assert.ok(!re.test("x/generated.js"));
});

test("findViolations: hardcoded FORBIDDEN ruleset catches generated/ anywhere", () => {
  const violations = findViolations(
    ["src/config-11ty/plugins/cms-config/preview/generated/x.js"],
    [FORBIDDEN],
  );
  assert.equal(violations.length, 1);
  assert.equal(violations[0].ignoreFile, "<check-pack>");
});

test("collectIgnoreRules: loads nested .npmignore under whitelisted dirs", () => {
  const rulesets = collectIgnoreRules();
  const bases = rulesets.map((r) => r.base);
  assert.ok(bases.includes("src/"));
  assert.ok(bases.includes("scripts/"));
});

test("findViolations: flags shipped paths matching an ignore rule", () => {
  const rulesets = [
    {
      ignoreFile: "src/.npmignore",
      base: "src/",
      rules: [
        { pattern: "**/*.test.js", regex: ignoreToRegex("**/*.test.js") },
      ],
    },
  ];
  const violations = findViolations(
    ["src/utils/x.test.js", "src/utils/x.js", "assets/logo.png"],
    rulesets,
  );
  assert.deepEqual(
    violations.map((v) => v.path),
    ["src/utils/x.test.js"],
  );
});

test("findViolations: rules only apply under their ignore file's dir", () => {
  const rulesets = [
    {
      ignoreFile: "src/.npmignore",
      base: "src/",
      rules: [
        { pattern: "**/README.md", regex: ignoreToRegex("**/README.md") },
      ],
    },
  ];
  const violations = findViolations(["README.md", "src/a/README.md"], rulesets);
  assert.deepEqual(
    violations.map((v) => v.path),
    ["src/a/README.md"],
  );
});
