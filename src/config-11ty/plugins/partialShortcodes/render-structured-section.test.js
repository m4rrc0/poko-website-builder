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

const PARTIALS_DIR = join(
  dirname(fileURLToPath(import.meta.url)),
  "../../../content/_partials",
);

const partials = {};
const ctx = {
  partial(name, data) {
    return partials[name].call(ctx, data);
  },
  renderTemplate: async (src) => src,
};

before(async () => {
  for (const n of [
    "_sectionGrid",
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
