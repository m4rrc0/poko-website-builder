// Footer-card regression: JS partials spread the whole cascade into nested
// `partialSc(name, {...data})` calls, so `data.pagePreview` (computed for
// every entry) is always present. The removed `pagePreview → _collectionItem`
// fallback in ctx.partial therefore turned ANY missing partial into a
// collection card (e.g. an `_collectionItem` article inside the page footer).
// Build parity: a missing partial renders "" (plugins/partials/index.js has
// no such fallback).
//
// Run: node --test src/config-11ty/plugins/cms-config/preview/preview-renderer.entry.test.js

import { test } from "node:test";
import assert from "node:assert/strict";
import { createRenderer } from "./preview-renderer.entry.js";

const renderer = createRenderer({
  getState: () => ({
    lang: "en",
    collectionName: "pages",
    entry: {},
    computed: {
      title: "Test Table",
      url: "/test-table/",
      pagePreview: { title: "Test Table", description: null, image: null },
    },
    page: {
      fileSlug: "test-table",
      filePathStem: "/en/pages/test-table",
      url: "/test-table/",
      lang: "en",
    },
    collections: {},
    siteData: {},
  }),
  constants: {},
});

test("missing partial renders empty even with pagePreview in scope", async () => {
  // `headless/page-footer` is a real bundled JS partial; the `_page-footer`
  // partial it delegates to does not exist anywhere.
  const html = await renderer.renderRich(
    '{% partial "headless/page-footer.11ty.js" %}',
  );
  assert.equal(html.trim(), "");
});

test("missing partial does not fall back to _collectionItem", async () => {
  const html = await renderer.renderRich('{% partial "nonexistent" %}');
  assert.equal(html.trim(), "");
});
