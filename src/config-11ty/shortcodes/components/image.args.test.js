import { test } from "node:test";
import assert from "node:assert/strict";
import { prepareImageArgs } from "./image.args.js";

// Top-level `data-*`/`aria-*` shortcode args must reach the <img> — they
// carry asset metadata (data-credit, data-license-*, …) and accessibility
// attrs. Without the passthrough they fall into `opts` (eleventy-img
// options) and are silently dropped.
test("prepareImageArgs routes data-*/aria-* args into imgAttributes", () => {
  const { imgAttributes, opts } = prepareImageArgs({
    src: "/_images/x.webp",
    "data-credit": "Jane Doe",
    "data-license-url": "https://example.com/license",
    "aria-hidden": "true",
  });
  assert.equal(imgAttributes["data-credit"], "Jane Doe");
  assert.equal(imgAttributes["data-license-url"], "https://example.com/license");
  assert.equal(imgAttributes["aria-hidden"], "true");
  assert.equal(opts["data-credit"], undefined);
  assert.equal(opts["aria-hidden"], undefined);
});

test("prepareImageArgs keeps non-data extra args in opts (eleventy-img options)", () => {
  const { imgAttributes, opts } = prepareImageArgs({
    src: "/_images/x.webp",
    widths: [100, 200],
    formats: ["avif"],
  });
  assert.deepEqual(opts.widths, [100, 200]);
  assert.deepEqual(opts.formats, ["avif"]);
  assert.equal(imgAttributes.widths, undefined);
});

test("prepareImageArgs: explicit imgAttributes merge under top-level args", () => {
  const { imgAttributes } = prepareImageArgs({
    src: "/_images/x.webp",
    alt: "top-level alt",
    imgAttributes: { alt: "nested alt", "data-credit": "nested credit" },
  });
  assert.equal(imgAttributes.alt, "top-level alt");
  assert.equal(imgAttributes["data-credit"], "nested credit");
});

test("prepareImageArgs preserves imgAttributes.alt when top-level alt absent", () => {
  // Regression: `alt` shorthand used to overwrite a nested alt with undefined.
  const { imgAttributes } = prepareImageArgs({
    src: "/_images/x.webp",
    imgAttributes: { alt: "nested alt" },
  });
  assert.equal(imgAttributes.alt, "nested alt");
});

test('prepareImageArgs emits alt="" when no alt is provided anywhere', () => {
  // Decorative-image fallback: keeps eleventy-img from throwing "Missing alt"
  // on bare `{% image src=… %}` calls.
  assert.equal(prepareImageArgs({ src: "/_images/x.webp" }).imgAttributes.alt, "");
  // explicit blank alt stays blank
  assert.equal(
    prepareImageArgs({ src: "/_images/x.webp", alt: "" }).imgAttributes.alt,
    "",
  );
});

test("prepareImageArgs drops nullish attribute args", () => {
  const { imgAttributes } = prepareImageArgs({
    src: "/_images/x.webp",
    "data-credit": null,
    imgAttributes: { title: null, "data-license-name": "ok" },
  });
  assert.equal(imgAttributes["data-credit"], undefined);
  assert.equal(imgAttributes.title, undefined);
  assert.equal(imgAttributes["data-license-name"], "ok");
});

test("wrapper arg picks the wrap tag", () => {
  assert.equal(
    prepareImageArgs({ src: "/_images/x.webp", wrapper: "figure" }).wrapperTag,
    "figure",
  );
  assert.equal(prepareImageArgs({ src: "/_images/x.webp" }).wrapperTag, "");
});
