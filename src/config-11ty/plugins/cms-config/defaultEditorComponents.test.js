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

test("accordion: fromBlock parses name, utilities and details items", () => {
  const block = `{% accordion accordionName="faq", tag="section", class="bleed", data-x="1" %}
{% details summary="First", open=true, tag="div", class="note" %}
Content one
{% enddetails %}
{% details "Second", class="warn" %}
Content two
{% enddetails %}
{% endaccordion %}`;
  const m = block.match(mod.accordion.pattern);
  const data = mod.accordion.fromBlock(m);

  assert.equal(data.exclusive.name, "faq");
  assert.equal(data.utilities.tag, "section");
  assert.equal(data.utilities.class, "bleed");
  assert.equal(data.utilities.attributes, 'data-x="1"');

  assert.equal(data.items.length, 2);
  assert.equal(data.items[0].summary, "First");
  assert.equal(data.items[0].open, true);
  assert.equal(data.items[0].content, "Content one");
  assert.equal(data.items[0].utilities.tag, "div");
  assert.equal(data.items[0].utilities.class, "note");
  // positional summary form
  assert.equal(data.items[1].summary, "Second");
  assert.equal(data.items[1].utilities.class, "warn");
});

test("accordion: toBlock serializes canonical markup", () => {
  const out = mod.accordion.toBlock({
    exclusive: { name: "faq" },
    utilities: { tag: "section", class: "bleed" },
    items: [
      { summary: "Q1", content: "A1", open: true, utilities: { tag: "div" } },
      { summary: "Q2", content: "A2" },
    ],
  });
  assert.match(out, /^\{% accordion accordionName="faq", tag="section", class="bleed" %\}/);
  assert.match(
    out,
    /\{% details summary="Q1", open=true, tag="div" %\}\nA1\n\{% enddetails %\}/,
  );
  assert.match(out, /\{% details summary="Q2" %\}\nA2\n\{% enddetails %\}/);
  assert.match(out, /\{% endaccordion %\}$/);
});

test("accordion: bare accordion with no name emits no accordionName attr", () => {
  const out = mod.accordion.toBlock({
    items: [{ summary: "Q", content: "A" }],
  });
  assert.match(out, /\{% accordion %\}/);
  assert.doesNotMatch(out, /accordionName=/);
});

test("accordion: summary quotes are escaped and parse back", () => {
  const out = mod.accordion.toBlock({
    items: [{ summary: 'Say "hi" there', content: "A" }],
  });
  const m = out.match(mod.accordion.pattern);
  const data = mod.accordion.fromBlock(m);
  assert.equal(data.items[0].summary, 'Say "hi" there');
});

test("accordion: percent signs in summaries preserve every item on re-save", () => {
  const items = [
    { summary: "50% off", content: "First" },
    { summary: 'Show "100%" and %} literally', content: "Second", open: true },
    { summary: "Plain", content: "Third" },
  ];
  const block = mod.accordion.toBlock({ items });
  const parsed = mod.accordion.fromBlock(block.match(mod.accordion.pattern));
  assert.deepEqual(parsed.items, items);
  assert.equal(mod.accordion.toBlock(parsed), block);
});

test("toggle: fromBlock parses kwargs, positional and positional+kwargs", () => {
  const m = `{% toggle summary="Q", open=true, accordionName="g", tag="div", class="note", data-x="1" %}
Body
{% endtoggle %}`.match(mod.toggle.pattern);
  const data = mod.toggle.fromBlock(m);

  assert.equal(data.summary, "Q");
  assert.equal(data.open, true);
  assert.equal(data.accordionName, "g");
  assert.equal(data.content, "Body");
  assert.equal(data.utilities.tag, "div");
  assert.equal(data.utilities.class, "note");
  assert.equal(data.utilities.attributes, 'data-x="1"');

  const pos = `{% toggle "Positional", open=true %}\nBody\n{% endtoggle %}`.match(
    mod.toggle.pattern,
  );
  const posData = mod.toggle.fromBlock(pos);
  assert.equal(posData.summary, "Positional");
  assert.equal(posData.open, true);
});

test("toggle: toBlock serializes canonical markup", () => {
  const out = mod.toggle.toBlock({
    summary: "Q",
    content: "A",
    open: true,
    accordionName: "g",
    utilities: { tag: "div", class: "note" },
  });
  assert.equal(
    out,
    '{% toggle summary="Q", open=true, accordionName="g", tag="div", class="note" %}\nA\n{% endtoggle %}',
  );
});

test("toggle: inline match inside a list item line", () => {
  const line = `- {% toggle summary="Q" %}body{% endtoggle %} and text`;
  const m = line.match(mod.toggle.pattern);
  assert.equal(mod.toggle.fromBlock(m).summary, "Q");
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

test("link onInsert: selectedMarkdown keeps inline formatting", () => {
  // Plain selection: the markdown is kept verbatim as `content`
  assert.deepEqual(
    mod.link.onInsert({ selectedMarkdown: "some **bold** _em_ `code`" }),
    { content: "some **bold** _em_ `code`" },
  );

  // Formatting inside the link text is kept in `content`
  assert.deepEqual(
    mod.link.onInsert({ selectedMarkdown: "[**bold** _em_](https://x.co)" }),
    {
      content: "**bold** _em_",
      linkType: { type: "external", url: "https://x.co" },
    },
  );

  // selectedMarkdown wins over selectedText when both are present
  assert.deepEqual(
    mod.link.onInsert({
      selectedText: "Click me",
      selectedMarkdown: "[Click **me**](https://x.co)",
    }),
    {
      content: "Click **me**",
      linkType: { type: "external", url: "https://x.co" },
    },
  );

  // Escaped chars in link text stay escaped — the richtext field unescapes them
  const esc = mod.link.onInsert({
    selectedMarkdown: "[a \\*literal\\* b](https://x.co)",
  });
  assert.equal(esc.content, "a \\*literal\\* b");
  assert.equal(esc.linkType.url, "https://x.co");
});

test("link onInsert: non-link markdown falls through to content verbatim", () => {
  // A link inside a larger selection isn't split out — the whole selection
  // becomes the link body, keeping its inline syntax
  assert.deepEqual(
    mod.link.onInsert({ selectedMarkdown: "click [here](https://x) now" }),
    { content: "click [here](https://x) now" },
  );

  // Reference-style links don't match the inline form — kept as-is
  assert.deepEqual(mod.link.onInsert({ selectedMarkdown: "[text][ref]" }), {
    content: "[text][ref]",
  });

  // An image isn't a link — kept as-is
  assert.deepEqual(mod.link.onInsert({ selectedMarkdown: "![alt](img.webp)" }), {
    content: "![alt](img.webp)",
  });
});

test("link onInsert: formatted selection round-trips through toBlock", () => {
  const data = mod.link.onInsert({
    selectedMarkdown: "[**bold** and `code`](https://x.co)",
  });
  assert.equal(
    mod.link.toBlock(data),
    '{% link url="https://x.co", type="external" %}**bold** and `code`{% endlink %}',
  );

  // Multi-block selection: block syntax goes to content, toBlock flattens it
  const multi = mod.link.toBlock(
    mod.link.onInsert({ selectedMarkdown: "a **bold**\n\nb" }),
  );
  assert.match(multi, /a \*\*bold\*\*<br>b\{% endlink %\}/);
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

// ---------------------------------------------------------------------------
// Nunjucks attr-boundary regressions — `%`, `>` and quoted `%}` inside attr
// values must not break tag-boundary detection (the "[^%] dropped accordion
// items" class of bug).
// ---------------------------------------------------------------------------

test("sections: % in item/header attrs preserves every block on re-save", () => {
  const block = `{% sectionGrid tag="main" %}
{% sectionHeader style="width:50%" %}
**Title**
{% endsectionHeader %}
{% grid tag="ul" %}
{% gridItem tag="li", style="width:50%" %}
One
{% endgridItem %}
{% gridItem tag="li" %}
Two
{% endgridItem %}
{% endgrid %}
{% endsectionGrid %}`;
  const m = firstMatch(block, mod.sectionGrid.pattern);
  const data = mod.sectionGrid.fromBlock(m);
  assert.equal(data.header.content, "**Title**");
  assert.equal(data.items.length, 2);
  assert.equal(data.items[0].utilities.attributes, 'style="width:50%"');
});

test("sections: % in layout tag attrs preserves the whole block", () => {
  const block = `{% sectionGrid %}
{% grid tag="ul", style="width:50%" %}
{% gridItem %}
One
{% endgridItem %}
{% endgrid %}
{% endsectionGrid %}`;
  const m = firstMatch(block, mod.sectionGrid.pattern);
  const data = mod.sectionGrid.fromBlock(m);
  assert.equal(data.utilities.attributes, 'style="width:50%"');
  assert.equal(data.items.length, 1);
  assert.equal(data.items[0].content, "One");
});

test("sectionBuilder: % in area attrs preserves all areas", () => {
  const block = `{% sectionBuilder %}
{% area style="width:50%" %}
hello
{% endarea %}
{% area %}
world
{% endarea %}
{% endsectionBuilder %}`;
  const m = firstMatch(block, mod.sectionBuilder.pattern);
  const data = mod.sectionBuilder.fromBlock(m);
  assert.equal(data.areas.length, 2);
  assert.equal(data.areas[0].utilities.attributes, 'style="width:50%"');
});

test("sectionCollection: % inside filters JSON preserves the collection", () => {
  const block = `{% sectionCollection %}
{% collection collection="pages", filters=[{"q":"50%"}] %}
x
{% endcollection %}
{% endsectionCollection %}`;
  const m = firstMatch(block, mod.sectionCollection.pattern);
  const data = mod.sectionCollection.fromBlock(m);
  assert.equal(data.collection, "pages");
  assert.deepEqual(data.sortAndFilterOptions.filters, [{ q: "50%" }]);
});

test("sectionCollection: > inside filters JSON still matches", () => {
  const block = `{% sectionCollection filters=[{"tag":"a>b"}] %}
{% collection collection="pages" %}
x
{% endcollection %}
{% endsectionCollection %}`;
  const m = firstMatch(block, mod.sectionCollection.pattern);
  assert.ok(m);
  assert.equal(mod.sectionCollection.fromBlock(m).collection, "pages");
});

test("gallery: URL-encoded %20 in image src survives re-save", () => {
  const block = `{% gallery %}
{% image src="image%20name.jpg" %}
{% image src="plain.jpg" %}
{% endgallery %}`;
  const m = block.match(mod.gallery.pattern);
  const data = mod.gallery.fromBlock(m);
  assert.deepEqual(data.images, ["image%20name.jpg", "plain.jpg"]);
});

test("toggle: > and quoted %} in summary parse and round-trip", () => {
  const gt = `{% toggle summary="A > B" %}\nBody\n{% endtoggle %}`;
  assert.equal(
    mod.toggle.fromBlock(gt.match(mod.toggle.pattern)).summary,
    "A > B",
  );

  const out = mod.toggle.toBlock({ summary: "x %} y", content: "Body" });
  assert.equal(
    mod.toggle.fromBlock(out.match(mod.toggle.pattern)).summary,
    "x %} y",
  );
});

test("wrapper: > and quoted %} in attrs parse and round-trip", () => {
  const gt = `{% wrapper tag="div", data-x="a > b" %}\nC\n{% endwrapper %}`;
  assert.equal(
    mod.wrapper.fromBlock(gt.match(mod.wrapper.pattern)).wrapperOptions
      .attributes,
    'data-x="a > b"',
  );

  const q = `{% wrapper tag="div", data-x="a %}b" %}\nC\n{% endwrapper %}`;
  const qd = mod.wrapper.fromBlock(q.match(mod.wrapper.pattern));
  assert.equal(qd.wrapperOptions.attributes, 'data-x="a %}b"');
  assert.equal(qd.content, "C");
});

test("accordion: > and %} in outer attrs parse and round-trip", () => {
  const gt = `{% accordion data-x="a > b" %}
{% details summary="S" %}
A
{% enddetails %}
{% endaccordion %}`;
  assert.equal(
    mod.accordion.fromBlock(gt.match(mod.accordion.pattern)).utilities
      .attributes,
    'data-x="a > b"',
  );

  const q = `{% accordion data-x="v %}w" %}
{% details summary="S" %}
A
{% enddetails %}
{% endaccordion %}`;
  const qd = mod.accordion.fromBlock(q.match(mod.accordion.pattern));
  assert.equal(qd.utilities.attributes, 'data-x="v %}w"');
  assert.equal(qd.items.length, 1);
});

test("link: quoted %} in url round-trips", () => {
  const block = `{% link url="a %}b", type="external" %}x{% endlink %}`;
  const data = mod.link.fromBlock(block.match(mod.link.pattern));
  assert.equal(data.linkType.url, "a %}b");
  assert.equal(data.content, "x");
});

test("image/embed/icon: quoted %} in attr values round-trips", () => {
  const img = `{% image src="x.jpg", alt="a %} b" %}`;
  assert.equal(
    mod.imageShortcode.fromBlock(img.match(mod.imageShortcode.pattern))
      .attributes.alt,
    "a %} b",
  );

  const emb = `{% embed url="u", title="a %}b" %}`;
  assert.equal(
    mod.embedShortcode.fromBlock(emb.match(mod.embedShortcode.pattern))
      .attributes.title,
    "a %}b",
  );

  const icn = `{% icon "lib:a", data-x="v %}w" %}`;
  assert.equal(
    mod.icon.fromBlock(icn.match(mod.icon.pattern)).icon.utilities.attributes,
    'data-x="v %}w"',
  );
});
