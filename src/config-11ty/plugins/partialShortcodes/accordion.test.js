/**
 * Dispatch tests for `_details` / `_accordion` — driven with a stubbed
 * 11ty `this` like gallery.test.js. `{% details %}` renders the
 * disclosure element; `{% accordion %}` stamps a shared `name` (the
 * `accordionName` kwarg — `name` would collide with page front matter) on every
 * child <details> lacking one (native exclusive accordion — one open at a
 * time) and only emits a wrapper when given tag/class/attrs.
 */
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";
import { makePartialHandlers } from "./handlers.js";

const PARTIALS_DIR = join(
  dirname(fileURLToPath(import.meta.url)),
  "../../../content/_partials",
);

const partials = {};
const ctx = {
  partial(name, data) {
    return partials[name].call(ctx, data);
  },
  // `this.renderTemplate` "njk,md" stand-in: block-md output shape.
  renderTemplate(src) {
    return Promise.resolve(`<p>${src}</p>`);
  },
};

before(async () => {
  for (const n of ["_details", "_toggle", "_accordion"]) {
    partials[n] = (await import(join(PARTIALS_DIR, `${n}.11ty.js`))).default;
  }
});

test("details renders summary + content, forwards attrs", async () => {
  const html = await partials._details.call(ctx, {
    content: "<p>body</p>",
    summary: "Why?",
    open: true,
    accordionName: "g1",
  });
  assert.match(html, /<details[^>]*\bname="g1"/);
  assert.match(html, /<details[^>]*\bopen\b/);
  assert.match(html, /<summary>Why\?<\/summary>/);
  assert.match(html, /<p>body<\/p>/);
});

test("details without summary emits no <summary> element", async () => {
  const html = await partials._details.call(ctx, { content: "x" });
  assert.doesNotMatch(html, /<summary/);
  assert.match(html, /<details>/);
});

test("details and toggle use only explicit summaries, not the page summary", async () => {
  const page = { summary: "Page summary" };
  const { details, toggle } = makePartialHandlers({
    renderContent: (src, _engine, data) => src.replace("{{ summary }}", data.summary),
    renderPartial(name, data) {
      return ctx.partial(name, { ...this.ctx, ...data, __cascade: this.ctx });
    },
  });
  for (const render of [details, toggle]) {
    const caller = { ctx: page };
    const bare = await render.call(caller, "{{ summary }}");
    assert.doesNotMatch(bare, /<summary>/);
    assert.match(bare, /Page summary/);
    const explicit = await render.call(caller, "Body", { summary: page.summary });
    assert.match(explicit, /<summary>Page summary<\/summary>/);
    const positional = await render.call(caller, "Body", "Local");
    assert.match(positional, /<summary>Local<\/summary>/);
  }
});

test("summary markdown renders then unwraps the block <p>", async () => {
  const html = await partials._details.call(ctx, {
    content: "x",
    summary: "**Bold** claim",
  });
  assert.match(html, /<summary>\*\*Bold\*\* claim<\/summary>/);
  assert.doesNotMatch(html, /<summary><p>/);
});

test("tag wraps the content below the summary, is never emitted", async () => {
  const html = await partials._details.call(ctx, {
    content: "<p>body</p>",
    summary: "Q",
    tag: "div",
  });
  assert.match(html, /<summary>Q<\/summary>\s*<div><p>body<\/p><\/div>/);
  assert.doesNotMatch(html, /<details[^>]*\btag=/);
});

test("no accordionName kwarg: details pass through unstamped (non-exclusive)", async () => {
  const html = await partials._accordion.call(ctx, {
    content:
      "<details><summary>a</summary></details>\n<details open><summary>b</summary></details>",
  });
  assert.doesNotMatch(html, /<details name=/);
});

// A page-level `name` (front matter) reaches partial props via the data
// cascade — it must never become the exclusive group.
test("cascaded `name` does not stamp children", async () => {
  const html = await partials._accordion.call(ctx, {
    name: "Test Table",
    content: "<details><summary>a</summary></details>",
  });
  assert.doesNotMatch(html, /<details name=/);
});

test("non-string or empty accordionName stamps nothing", async () => {
  for (const accordionName of [true, 0, ""]) {
    const html = await partials._accordion.call(ctx, {
      accordionName,
      content: "<details><summary>a</summary></details>",
    });
    assert.doesNotMatch(html, /<details name=/);
  }
});

test("explicit accordionName kwarg is the group; child names are kept", async () => {
  const html = await partials._accordion.call(ctx, {
    accordionName: "faq",
    content:
      "<details><summary>a</summary></details>\n<details name=\"own\"><summary>b</summary></details>",
  });
  assert.match(html, /<details name="faq"><summary>a<\/summary>/);
  assert.match(html, /<details name="own"><summary>b<\/summary>/);
});

test("no tag/class/attrs: children stream through unwrapped", async () => {
  const html = await partials._accordion.call(ctx, {
    content: "<details><summary>a</summary></details>",
  });
  assert.doesNotMatch(html, /<div|class="accordion"/);
});

test("tag/class/attrs emit the wrapper; `accordionName` never leaks onto it", async () => {
  const html = await partials._accordion.call(ctx, {
    accordionName: "faq",
    tag: "section",
    class: "bleed",
    id: "a1",
    content: "<details><summary>a</summary></details>",
  });
  assert.match(html, /<section class="accordion bleed" id="a1">/);
  assert.doesNotMatch(html, /<section[^>]*\bname=/);
});

test("toggle emits the details markup on one line", async () => {
  const html = await partials._toggle.call(ctx, {
    content: "<ul>\n<li>a</li>\n<li>b</li>\n</ul>",
    summary: "T",
    open: true,
    accordionName: "g",
  });
  assert.doesNotMatch(html, /\n/);
  assert.match(html, /^<details name="g" open><summary>T<\/summary><ul><li>a<\/li><li>b<\/li><\/ul><\/details>$/);
});

test("toggle keeps <pre> content newlines intact", async () => {
  const html = await partials._toggle.call(ctx, {
    content: "<pre><code>line1\nline2</code></pre>",
    summary: "T",
  });
  assert.match(html, /line1\nline2/);
  assert.match(html, /<details[^>]*><summary>T<\/summary>\s*<pre>/);
});

test("toggle handler maps a bare string arg to summary", async () => {
  const seen = [];
  const { toggle } = makePartialHandlers(stubDeps(seen));
  await toggle.call({}, "body", "Q?");
  assert.equal(seen[0].name, "_toggle");
  assert.equal(seen[0].data.summary, "Q?");
});

test("non-details content is left alone", async () => {
  const html = await partials._accordion.call(ctx, {
    accordionName: "faq",
    content: "<p>intro</p>\n<details><summary>a</summary></details>",
  });
  assert.match(html, /^<p>intro<\/p>$/m);
  assert.match(html, /<details name="faq"/);
});

// Handlers: `{% details "T" %}` / `{% accordion "faq" %}` bare-string sugar
// alongside the kwargs form; `{% details "T", open=true %}` lands the
// kwargs object one slot later and is folded back.
const stubDeps = (seen) => ({
  renderPartial: (name, data) => {
    seen.push({ name, data });
    return Promise.resolve("");
  },
  renderContent: (src) => Promise.resolve(`R:${src}`),
});

test("details handler maps a bare string arg to summary", async () => {
  const seen = [];
  const { details } = makePartialHandlers(stubDeps(seen));
  await details.call({}, "body", "Q?");
  assert.equal(seen[0].name, "_details");
  assert.equal(seen[0].data.summary, "Q?");
  assert.equal(seen[0].data.content, "R:body");
});

test("details handler passes kwargs through", async () => {
  const seen = [];
  const { details } = makePartialHandlers(stubDeps(seen));
  await details.call({}, "body", {
    __keywords: true,
    summary: "S",
    open: true,
  });
  assert.equal(seen[0].data.summary, "S");
  assert.equal(seen[0].data.open, true);
});

test("details handler folds a trailing kwargs object back in", async () => {
  const seen = [];
  const { details } = makePartialHandlers(stubDeps(seen));
  await details.call({}, "body", "T", { __keywords: true, open: true });
  assert.equal(seen[0].data.summary, "T");
  assert.equal(seen[0].data.open, true);
  assert.equal(seen[0].data.__keywords, undefined);
});

test("accordion handler maps a bare string arg to accordionName", async () => {
  const seen = [];
  const { accordion } = makePartialHandlers(stubDeps(seen));
  await accordion.call({}, "body", "faq");
  assert.equal(seen[0].name, "_accordion");
  assert.equal(seen[0].data.accordionName, "faq");
});
