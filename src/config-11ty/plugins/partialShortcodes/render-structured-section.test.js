/**
 * End-to-end render tests for the unified styles object — drives the real
 * `_section*` partial + inner partials with a stubbed 11ty `this` context.
 * Covers the new flat `utilities` shape (`{ <group>, class, tag,
 * attributes }`) and the legacy shapes (nested `sectionWrapper.utilities`,
 * flat `class` siblings).
 */
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";
import { extraAttrsString } from "./render-structured-section.js";

const PARTIALS_DIR = join(
  dirname(fileURLToPath(import.meta.url)),
  "../../../content/_partials",
);

const partials = {};
const ctx = {
  partial(name, data) {
    // Mimic renderPartial (plugins/partials/index.js): the whole cascade is
    // spread into the partial's data at top level, `__cascade` preserved.
    return partials[name].call(ctx, { ...(data?.__cascade ?? {}), ...data });
  },
  renderTemplate: async (src) => src,
};

before(async () => {
  for (const n of [
    "_sectionGrid",
    "_sectionRaw",
    "_grid",
    "_gridItem",
    "_sectionHeader",
    "_sectionFooter",
  ]) {
    partials[n] = (await import(join(PARTIALS_DIR, `${n}.11ty.js`))).default;
  }
});

test("new flat styles shape: tag/class/attributes reach markup", async () => {
  const html = await partials._sectionGrid.call(ctx, {
    header: { content: "H", utilities: { tag: "hgroup" } },
    items: [
      {
        content: "A",
        utilities: { tag: "li", class: "x", attributes: 'data-1="a"' },
      },
    ],
    utilities: { tag: "ul", spacing: ["squash"] },
    sectionWrapper: { tag: "main", class: "wrap", attributes: 'id="s"' },
    footer: { content: "F", utilities: { attributes: 'data-f="1"' } },
  });

  assert.match(html, /<main class="section-grid wrap" id="s">/);
  assert.match(html, /<hgroup class="area header +">/);
  assert.match(html, /<ul class="layout area main list-grid switcher squash"/);
  assert.match(html, /<li class="cell item-grid x" data-1="a">/);
  assert.match(html, /<footer class="area footer +" data-f="1">/);
});

test("legacy shapes stay compatible", async () => {
  const html = await partials._sectionGrid.call(ctx, {
    header: { content: "H", class: "h-cls" },
    items: [{ content: "A", class: "i-cls" }],
    class: "layout-cls",
    sectionWrapper: {
      utilities: { spacing: ["squash"] },
      class: "sw-cls",
      attributes: 'id="s"',
    },
  });

  assert.match(html, /<section class="section-grid sw-cls squash" id="s">/);
  assert.match(html, /<header class="area header h-cls">/);
  assert.match(html, /<div class="layout area main list-grid switcher layout-cls"/);
  assert.match(html, /<div class="cell item-grid i-cls">/);
  // `data.class` (layout level) must NOT leak to the outer section.
  assert.doesNotMatch(html, /section-grid layout-cls/);
});

test("extraAttrsString subtracts data-cascade keys", () => {
  const cascade = { brand: {}, page: { url: "/" }, lang: "fr" };
  // Partial destructures `__cascade` out and forwards it (the common shape).
  assert.equal(
    extraAttrsString({ foo: "1", lang: "fr" }, "", cascade),
    ' foo="1"',
  );
  // Partial leaves `__cascade` inside `...attrs` — helper consumes it itself.
  assert.equal(
    extraAttrsString({ ...cascade, __cascade: cascade, foo: "1" }, ""),
    ' foo="1"',
  );
});

test("data cascade keys never leak into emitted attributes", async () => {
  const html = await partials._sectionGrid.call(ctx, {
    __cascade: {
      secretEnv: "TOPSECRET",
      brandConfig: { x: 1 },
      page: { url: "/" },
    },
    header: { content: "H" },
    items: [{ content: "A" }],
  });
  assert.match(html, /<header class="area header +">/);
  assert.doesNotMatch(html, /secretEnv|TOPSECRET|brandConfig|page="/);
});

// Sveltia "Linking to the Edit Pane": `data-key-path` marks are CMS-preview
// only — builds never stamp the prop, so nothing may emit by default.
test("no data-key-path emitted by default", async () => {
  const html = await partials._sectionGrid.call(ctx, {
    header: { content: "H" },
    items: [{ content: "A" }],
    footer: { content: "F" },
  });
  assert.doesNotMatch(html, /data-key-path/);
});

test("data-key-path propagates to section and block fields", async () => {
  const html = await partials._sectionGrid.call(ctx, {
    "data-key-path": "sections.1",
    header: { content: "H" },
    items: [{ content: "A" }, { content: "B" }],
    footer: { content: "F" },
  });
  assert.match(html, /data-key-path="sections\.1"/);
  assert.match(html, /data-key-path="sections\.1\.header"/);
  assert.match(html, /data-key-path="sections\.1\.items\.0"/);
  assert.match(html, /data-key-path="sections\.1\.items\.1"/);
  assert.match(html, /data-key-path="sections\.1\.footer"/);
});

// `{% sections %}` spreads the whole section object onto the partial —
// `sectionWrapper` arrives as a prop and must be CONSUMED (its styles go to
// the outer element), never emitted as `sectionWrapper="[object Object]"`.
test("sectionRaw consumes sectionWrapper; stray objects never emit", async () => {
  const html = await partials._sectionRaw.call(ctx, {
    content: "Body",
    sectionWrapper: {
      variant: ["palette--contrast"],
      tag: "article",
      attributes: 'id="raw"',
    },
    layoutOptions: { type: "ignored" },
  });
  assert.match(html, /<article class="section-raw palette--contrast" id="raw">/);
  assert.doesNotMatch(html, /sectionWrapper|layoutOptions|\[object Object\]/);
});

test("extraAttrsString skips non-scalar values", () => {
  assert.equal(
    extraAttrsString({ obj: { a: 1 }, arr: [1], fn() {}, ok: "y", n: 3 }, ""),
    ' ok="y" n="3"',
  );
});
