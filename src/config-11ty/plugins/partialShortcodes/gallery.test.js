/**
 * Dispatch tests for the `_gallery` partial — drives it with a stubbed 11ty
 * `this` context against the real layout partials (`_grid`, `_twoColumns`,
 * `_flow`, `_reel`). `type` selects the layout family; no type emits a plain
 * `.gallery` wrapper. `class`/`tag`/leftover kwargs reach the wrapper.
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
};

before(async () => {
  for (const n of ["_gallery", "_grid", "_twoColumns", "_flow", "_reel"]) {
    partials[n] = (await import(join(PARTIALS_DIR, `${n}.11ty.js`))).default;
  }
});

test("no type: plain .gallery wrapper keeps tag/class/attrs", async () => {
  const html = await partials._gallery.call(ctx, {
    content: "<img src='a'>",
    tag: "figure",
    class: "bleed",
    id: "g1",
  });
  assert.match(html, /<figure class="gallery bleed" id="g1">/);
  assert.match(html, /<img src='a'>/);
});

test("grid-fluid dispatches to _grid with layout vars", async () => {
  const html = await partials._gallery.call(ctx, {
    content: "<img src='a'>",
    type: "grid-fluid",
    gap: "1em",
    columns: 3,
    class: "bleed",
  });
  assert.match(html, /class="layout area main list-grid grid-fluid gallery bleed"/);
  assert.match(html, /--columns: 3;/);
  assert.match(html, /--gap: 1em;/);
});

test("switcher and fixedFluid dispatch to _twoColumns", async () => {
  const switcher = await partials._gallery.call(ctx, {
    content: "<img src='a'>",
    type: "switcher",
    widthWrap: "30rem",
  });
  assert.match(switcher, /class="layout area main two-columns switcher gallery"/);
  assert.match(switcher, /--width-wrap: 30rem;/);

  const fixedFluid = await partials._gallery.call(ctx, {
    content: "<img src='a'>",
    type: "fixedFluid",
    fixedSide: "fixedRight",
    widthFixed: "20rem",
  });
  assert.match(
    fixedFluid,
    /class="layout area main two-columns fixed-fluid fixed-right gallery"/,
  );
  assert.match(fixedFluid, /--width-fixed: 20rem;/);
});

test("flow dispatches to _flow", async () => {
  const html = await partials._gallery.call(ctx, {
    content: "<img src='a'>",
    type: "flow",
    gap: "2em",
  });
  assert.match(html, /class="layout area main list-flow flow +gallery"/);
  assert.match(html, /--flow-space: 2em;/);
});

test("reel dispatches to _reel", async () => {
  const html = await partials._gallery.call(ctx, {
    content: "<img src='a'>",
    type: "reel",
    itemWidth: "20rem",
    noBar: true,
  });
  assert.match(html, /class="layout area main list-reel reel no-bar gallery"/);
  assert.match(html, /--item-width: 20rem;/);
});
