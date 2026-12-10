import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { loadBrandData } from "./load.js";

const seedBrandDir = async (root) => {
  const brandDir = path.join(root, "_data", "brand");
  await mkdir(brandDir, { recursive: true });
  await writeFile(path.join(brandDir, "colors.yaml"), "primary: red\n");
};

test("loadBrandData treats path separators as data, not glob escapes", async (t) => {
  // A `\` in the path is a valid directory-name character on POSIX and the
  // normal separator on Windows — an unescaped path interpolated into a glob
  // pattern reads it as an escape character and matches nothing.
  const root = await mkdtemp(path.join(os.tmpdir(), "poko-brand-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const dataDir = path.join(root, "site\\_content");
  await seedBrandDir(dataDir);

  const brand = loadBrandData(dataDir);
  assert.deepEqual(brand.colors, { primary: "red" });
});

test("loadBrandData reads brand files when the path contains glob metacharacters", async (t) => {
  // `{a,b}` is a brace expansion — an unescaped path in a glob pattern looks
  // for directories `a` and `b` instead of the literal name.
  const root = await mkdtemp(path.join(os.tmpdir(), "poko-brand {a,b}-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await seedBrandDir(root);

  const brand = loadBrandData(root);
  assert.deepEqual(brand.colors, { primary: "red" });
});

test("loadBrandData merges brand/*.yaml files over legacy brand.yaml", async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "poko-brand-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await seedBrandDir(root);
  await writeFile(
    path.join(root, "_data", "brand.yaml"),
    "tone: legacy\ncolors:\n  primary: legacy\n",
  );
  await writeFile(
    path.join(root, "_data", "brand", "typography.yml"),
    "body: Inter\n",
  );

  const brand = loadBrandData(root);
  assert.deepEqual(brand, {
    tone: "legacy",
    colors: { primary: "red" },
    typography: { body: "Inter" },
  });
});

test("loadBrandData skips dotfiles, matching glob's default behavior", async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "poko-brand-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await seedBrandDir(root);
  await writeFile(
    path.join(root, "_data", "brand", ".hidden.yaml"),
    "secret: x\n",
  );

  assert.equal(loadBrandData(root)[".hidden"], undefined);
});

test("loadBrandData resolves same-stem .yml/.yaml collisions deterministically", async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "poko-brand-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await seedBrandDir(root);
  const brandDir = path.join(root, "_data", "brand");
  // `.yml` written first so an unsorted listing would apply it first and let
  // `.yaml` win — the sort is what makes `.yml` the deterministic winner.
  await writeFile(path.join(brandDir, "stem.yml"), "v: yml\n");
  await writeFile(path.join(brandDir, "stem.yaml"), "v: yaml\n");

  // Sorted order puts `stem.yaml` before `stem.yml` — `.yml` always wins.
  assert.equal(loadBrandData(root).stem.v, "yml");
});

test("loadBrandData returns an empty object when no brand data exists", async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "poko-brand-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  assert.deepEqual(loadBrandData(root), {});
});
