import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  assetMetaPath,
  readAssetMetadata,
  localized,
  applyAssetMeta,
  objectToHtml,
} from "./image.js";

// --- assetMetaPath -----------------------------------------------------------

// Sveltia writes `.sveltia/media/<repo-asset-path>.json`; the repo path is
// `media_folder` (/${CONTENT_DIR}/_images) + the asset's public path.
test("assetMetaPath maps CMS image paths to .sveltia/media/…", () => {
  assert.equal(
    assetMetaPath("/_images/photo.webp"),
    ".sveltia/media/_content/_images/photo.webp.json",
  );
  // fs-relative form resolves identically
  assert.equal(
    assetMetaPath("_content/_images/photo.webp"),
    ".sveltia/media/_content/_images/photo.webp.json",
  );
  assert.equal(
    assetMetaPath("/_images/nested/dir/photo.webp"),
    ".sveltia/media/_content/_images/nested/dir/photo.webp.json",
  );
});

test("assetMetaPath returns null for non-media sources", () => {
  assert.equal(assetMetaPath("/images/plain.png"), null);
  assert.equal(assetMetaPath("https://cdn.example.com/x.webp"), null);
  assert.equal(assetMetaPath(undefined), null);
  assert.equal(assetMetaPath(null), null);
});

// --- readAssetMetadata -------------------------------------------------------

test("readAssetMetadata parses valid JSON, null on missing or invalid", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "poko-meta-"));
  t.after(() => rm(dir, { recursive: true, force: true }));

  const good = join(dir, "good.jpg.json");
  await writeFile(good, JSON.stringify({ credit: "Jane", tags: ["a"] }));
  assert.deepEqual(await readAssetMetadata(good), {
    credit: "Jane",
    tags: ["a"],
  });

  assert.equal(await readAssetMetadata(join(dir, "absent.json")), null);

  const bad = join(dir, "bad.json");
  await writeFile(bad, "{not json");
  assert.equal(await readAssetMetadata(bad), null);
});

// --- localized ---------------------------------------------------------------

test("localized picks lang, falls back to _default then first value", () => {
  const alt = { en: "English alt", fr: "alt français", _default: "default alt" };
  assert.equal(localized(alt, "fr"), "alt français");
  assert.equal(localized(alt, "de"), "default alt");
  // no _default → first declared value
  assert.equal(localized({ ja: "日本語" }, "en"), "日本語");
  // plain string passes through (non-i18n sites may store a bare string)
  assert.equal(localized("plain", "en"), "plain");
  assert.equal(localized(undefined, "en"), undefined);
  assert.equal(localized(null, "en"), undefined);
});

// --- applyAssetMeta ----------------------------------------------------------

const FULL_META = {
  credit: 'Photo by <a href="https://unsplash.com/@j">Jane</a>',
  source: { service: "unsplash", id: "abc123", url: "https://unsplash.com/photos/abc123" },
  license: { name: "Unsplash License", url: "https://unsplash.com/license" },
  alt: { en: "A red barn", _default: "A red barn" },
  description: { en: "Barn built in 1902." },
  tags: ["farm", "winter"],
  focus: { x: 30, y: 70 },
  fields: { location: { en: "Hokkaido" }, year: 2024 },
};

test("applyAssetMeta maps every spec-table key", () => {
  const out = applyAssetMeta({ src: "/_images/x.webp" }, FULL_META, "en");
  assert.equal(out.alt, "A red barn");
  assert.equal(out.objectPosition, "30% 70%");
  assert.equal(out["data-credit"], 'Photo by <a href="https://unsplash.com/@j">Jane</a>');
  assert.equal(out["data-license-name"], "Unsplash License");
  assert.equal(out["data-license-url"], "https://unsplash.com/license");
  assert.equal(out["data-description"], "Barn built in 1902.");
  assert.equal(out["data-source-service"], "unsplash");
  assert.equal(out["data-source-id"], "abc123");
  assert.equal(out["data-source-url"], "https://unsplash.com/photos/abc123");
  assert.equal(out["data-tags"], '["farm","winter"]');
  assert.equal(out["data-field-location"], "Hokkaido");
  assert.equal(out["data-field-year"], "2024");
});

test("applyAssetMeta: explicit args and imgAttributes win over metadata", () => {
  const out = applyAssetMeta(
    {
      src: "/_images/x.webp",
      alt: "manual alt",
      "data-credit": "manual credit",
      imgAttributes: { "data-license-name": "manual license" },
    },
    FULL_META,
    "en",
  );
  assert.equal(out.alt, "manual alt");
  assert.equal(out["data-credit"], "manual credit");
  // explicit imgAttributes value blocks the metadata fill too
  assert.equal(out["data-license-name"], undefined); // meta not injected top-level
  assert.equal(out.imgAttributes["data-license-name"], "manual license");
  // untouched keys still fill
  assert.equal(out["data-description"], "Barn built in 1902.");
});

test("applyAssetMeta tolerates a sparse metadata object", () => {
  const out = applyAssetMeta({ src: "/_images/x.webp" }, { credit: "Jane" }, "en");
  assert.equal(out["data-credit"], "Jane");
  assert.equal(out.alt, undefined);
  assert.equal(out.objectPosition, undefined);
  assert.equal(out["data-tags"], undefined);
});

test("applyAssetMeta emits no attributes for nullish metadata values", () => {
  const out = applyAssetMeta(
    { src: "/_images/x.webp" },
    { credit: null, license: { name: null, url: "https://x" }, alt: {} },
    "en",
  );
  assert.equal(out["data-credit"], undefined);
  assert.equal(out["data-license-name"], undefined);
  assert.equal(out["data-license-url"], "https://x");
  assert.equal(out.alt, undefined);
});

test("applyAssetMeta skips field names unsafe as attribute names", () => {
  const out = applyAssetMeta(
    { src: "/_images/x.webp" },
    {
      fields: {
        location: "Hokkaido",
        'evil" onclick="alert(1)': "x",
        "has space": "y",
        "": "z",
      },
    },
    "en",
  );
  assert.equal(out["data-field-location"], "Hokkaido");
  for (const key of Object.keys(out)) {
    assert.match(key, /^[a-zA-Z0-9_-]+$/);
  }
  assert.equal(Object.keys(out).length, 2); // src + data-field-location
});

// --- objectToHtml ------------------------------------------------------------

// Serializes eleventy-img's generateObject tree like its mapObjectToHTML —
// but escapes EVERY attribute value (stock only escapes `alt`, which would
// emit a credit's HTML links raw).
test("objectToHtml serializes a plain img node", () => {
  assert.equal(
    objectToHtml({ img: { src: "a.webp", alt: "", loading: "lazy" } }),
    '<img src="a.webp" alt="" loading="lazy">',
  );
});

test("objectToHtml serializes picture + children, skipping @children", () => {
  assert.equal(
    objectToHtml({
      picture: {
        "@children": [
          { source: { type: "image/avif", srcset: "a-1.avif 1x" } },
          { img: { src: "a.jpg", alt: "x" } },
        ],
      },
    }),
    '<picture><source type="image/avif" srcset="a-1.avif 1x"><img src="a.jpg" alt="x"></picture>',
  );
});

test("objectToHtml escapes every attribute value (credit HTML is safe)", () => {
  assert.equal(
    objectToHtml({
      img: {
        src: "a.webp",
        alt: 'has "quotes"',
        "data-credit": 'Photo by <a href="https://x">J&J</a>',
      },
    }),
    '<img src="a.webp" alt="has &quot;quotes&quot;" data-credit="Photo by &lt;a href=&quot;https://x&quot;&gt;J&amp;J&lt;/a&gt;">',
  );
});

test("objectToHtml always emits inline markup", () => {
  // whitespaceMode:"block" support was dropped — nothing in the pipeline sets
  // htmlOptions.whitespaceMode. Re-add the second param if it ever comes back.
  assert.equal(
    objectToHtml({
      picture: { "@children": [{ img: { src: "a.jpg" } }] },
    }),
    '<picture><img src="a.jpg"></picture>',
  );
});
