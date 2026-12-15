/**
 * Round-trip tests for the unified "Styles & Attributes" object field:
 * parsing njk shortcode attrs into the `utilities` styles object
 * (`{ <group>, class?, tag?, attributes? }`) and serializing it back to
 * top-level tag kwargs.
 *
 * `defaultEditorComponents.js` imports the generated `./env.js` — the test
 * stubs it with the real serialized shapes before importing the module.
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { writeFileSync, rmSync, existsSync } from "node:fs";
import {
  utilityClassGroups,
  utilitiesField,
  htmlTagOptions,
} from "./utility-classes.js";

const envPath = new URL("./env.js", import.meta.url);
const stub = `export const env = { CONTENT_DIR: "" };
export const activeCollections = [];
export const editorComponents = [];
export const iconLists = {};
export const utilityClassGroups = ${JSON.stringify(utilityClassGroups)};
export const utilitiesField = ${JSON.stringify(utilitiesField)};
export const htmlTagOptions = ${JSON.stringify(htmlTagOptions)};
`;

let mod;
before(async () => {
  assert.equal(
    existsSync(envPath),
    false,
    "env.js must not exist in src — it is generated into dist/admin",
  );
  writeFileSync(envPath, stub);
  mod = await import("./defaultEditorComponents.js");
});
after(() => rmSync(envPath, { force: true }));

const SECTION_GRID = `{% sectionGrid tag="main", class="squash extra", data-foo="bar" %}
{% sectionHeader tag="hgroup", class="text-center" %}
**Title**
{% endsectionHeader %}
{% grid tag="ul", type="switcher", class="flow", data-x="1" %}
{% gridItem tag="li", class="item-x" %}
One
{% endgridItem %}
{% endgrid %}
{% sectionFooter %}
*Foot*
{% endsectionFooter %}
{% endsectionGrid %}`;

const firstMatch = (block, pattern) =>
  [...block.matchAll(pattern)][0] ?? null;

test("fromBlock: attrs parse into nested utilities styles objects", () => {
  const m = firstMatch(SECTION_GRID, mod.sectionGrid.pattern);
  const data = mod.sectionGrid.fromBlock(m);

  // Outer section — flat styles object on `sectionWrapper`
  assert.equal(data.sectionWrapper.tag, "main");
  assert.equal(data.sectionWrapper.class, "extra");
  assert.deepEqual(data.sectionWrapper.spacing, ["squash"]);
  assert.equal(data.sectionWrapper.attributes, 'data-foo="bar"');

  // Inner layout element — `data.utilities`
  assert.equal(data.utilities.tag, "ul");
  assert.equal(data.utilities.class, "flow");
  assert.equal(data.utilities.attributes, 'data-x="1"');
  assert.equal(data.layoutOptions.type, "switcher");

  // Items / header
  assert.equal(data.items[0].utilities.tag, "li");
  assert.equal(data.items[0].utilities.class, "item-x");
  assert.deepEqual(data.header.utilities.typography, ["text-center"]);
  assert.equal(data.header.utilities.tag, "hgroup");
  assert.equal(data.footer.utilities, undefined);
});

test("toBlock: styles objects serialize back to top-level kwargs", () => {
  const m = firstMatch(SECTION_GRID, mod.sectionGrid.pattern);
  const data = mod.sectionGrid.fromBlock(m);
  const out = mod.sectionGrid.toBlock(data);

  assert.match(out, /\{% sectionGrid tag="main", class="squash extra", data-foo="bar" %\}/);
  assert.match(out, /\{% sectionHeader tag="hgroup", class="text-center" %\}/);
  assert.match(out, /\{% grid tag="ul", type="switcher", class="flow", data-x="1" %\}/);
  assert.match(out, /\{% gridItem tag="li", class="item-x" %\}/);
});

test("wrapper: tag folds into wrapperOptions and serializes first", () => {
  const block = `{% wrapper tag="section", class="palette--pop box" %}
Content
{% endwrapper %}`;
  const m = block.match(mod.wrapper.pattern);
  const data = mod.wrapper.fromBlock(m);

  assert.equal(data.wrapperOptions.tag, "section");
  assert.deepEqual(data.wrapperOptions.variant, ["palette--pop"]);
  assert.equal(data.wrapperOptions.class, "box");

  const out = mod.wrapper.toBlock(data);
  assert.match(out, /\{% wrapper tag="section", class="palette--pop box" %\}/);
});

test("empty styles objects emit nothing", () => {
  const out = mod.wrapper.toBlock({ content: "x" });
  assert.match(out, /\{% wrapper tag="div" %\}/);
});

test("image: styles object sits on attributes, sibling of advanced", () => {
  const block = `{% image src="x.webp", alt="a", class="squash box", loading="lazy", data-e="1" %}`;
  const m = block.match(mod.imageShortcode.pattern);
  const data = mod.imageShortcode.fromBlock(m);

  assert.deepEqual(data.attributes.utilities.spacing, ["squash"]);
  assert.equal(data.attributes.utilities.class, "box");
  assert.equal(data.attributes.utilities.attributes, 'data-e="1"');
  assert.equal(data.attributes.advanced.loading, "lazy");
  assert.equal(data.attributes.advanced.utilities, undefined);

  const out = mod.imageShortcode.toBlock(data);
  assert.match(
    out,
    /\{% image src="x.webp", alt="a", class="squash box", loading="lazy", data-e="1" %\}/,
  );
});

test("link onInsert: markdown link, mailto and bare email populate fields", () => {
  assert.deepEqual(mod.link.onInsert({ selectedText: "[Hello](https://x.co)" }), {
    content: "Hello",
    linkType: { type: "external", url: "https://x.co" },
  });
  assert.deepEqual(
    mod.link.onInsert({ selectedText: "[Hello email](marc@poko.eco)" }),
    { content: "Hello email", linkType: { type: "email", url: "marc@poko.eco" } },
  );

  const mailto = mod.link.onInsert({
    selectedText: "[C](mailto:a@b.cd?subject=Hi%20X&cc=d@e.f)",
  });
  assert.equal(mailto.linkType.type, "email");
  assert.equal(mailto.linkType.url, "a@b.cd");
  assert.equal(mailto.linkType.advanced.subject, "Hi X");
  assert.equal(mailto.linkType.advanced.cc, "d@e.f");

  assert.deepEqual(mod.link.onInsert({ selectedText: "a@b.cd" }), {
    content: "",
    linkType: { type: "email", url: "a@b.cd" },
  });
  assert.deepEqual(mod.link.onInsert({ selectedText: "plain" }), {
    content: "plain",
  });
});

test("link onInsert: Sveltia-escaped brackets still match", () => {
  const out = mod.link.onInsert({
    selectedText: "[Hello Link\\](https://www.poko.eco/)",
  });
  assert.equal(out.content, "Hello Link");
  assert.equal(out.linkType.url, "https://www.poko.eco/");
});

test("link: content newlines serialize as <br> and parse back", () => {
  const block = `{% link url="https://x.co", type="external" %}a<br>b{% endlink %}`;
  const data = mod.link.fromBlock(block.match(mod.link.pattern));
  assert.equal(data.content, "a\nb");
  assert.equal(data.linkType.type, "external");

  const out = mod.link.toBlock(data);
  assert.match(out, /a<br>b\{%\s*endlink\s*%\}/);
  assert.doesNotMatch(out, /\n/);
});

test("link: pattern stays inline — multiline content does not match", () => {
  const multi = `{% link url="x" %}a\n\nb{% endlink %}`;
  assert.equal(multi.match(mod.link.pattern), null);
});

test("link: {% endlink %} inside content is escaped on serialize", () => {
  const out = mod.link.toBlock({
    content: "a {% endlink %} b",
    linkType: { type: "external", url: "x" },
  });
  assert.match(out, /a \{\\% endlink %\} b\{%\s*endlink\s*%\}$/);
});
