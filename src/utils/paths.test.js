import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import fglob from "fast-glob";
import { globJoin, toGlobPattern } from "./paths.js";

test("globJoin keeps glob metacharacters in the path part literal", async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "poko-paths {a,b}-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const dir = path.join(root, "site (v2)");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "a.yaml"), "k: v\n");

  const matches = await fglob(globJoin(dir, "*.yaml"));
  assert.equal(matches.length, 1);
  assert.equal(path.basename(matches[0]), "a.yaml");
});

test("globJoin escapes only the path part, not the glob tails", () => {
  assert.equal(
    globJoin("a [b]", "*", "x.yaml"),
    `${toGlobPattern("a [b]")}/*/x.yaml`,
  );
  assert.equal(globJoin("dir"), toGlobPattern("dir"));
});
