import { test } from "node:test";
import assert from "node:assert/strict";
import {
  classListFromUtilities,
  commonAttributesField,
  htmlTagOptions,
  utilitiesField,
} from "./utility-classes.js";

// The styles object carries `class`, `tag` and `attributes` alongside the
// picker groups — `class` merges into the class list; `tag`/`attributes`
// must never become class tokens.
test("classListFromUtilities skips tag/attributes, keeps class + groups", () => {
  const out = classListFromUtilities({
    spacing: ["squash", "breathe"],
    palette: "main",
    class: "free-hand another",
    tag: "article",
    attributes: 'data-x="1" hidden',
  });
  const tokens = out.split(" ");
  assert.ok(tokens.includes("squash"));
  assert.ok(tokens.includes("breathe"));
  assert.ok(tokens.includes("palette-main"));
  assert.ok(tokens.includes("free-hand"));
  assert.ok(tokens.includes("another"));
  assert.ok(!tokens.includes("article"), "tag value leaked into classes");
  assert.ok(!tokens.some((t) => t.includes("data-x")), "attrs leaked");
  assert.ok(!tokens.includes("hidden"));
});

test("commonAttributesField: pickers → class → tag → attributes", () => {
  const field = commonAttributesField();
  const names = field.fields.map((f) => f.name);
  assert.equal(names.at(-3), "class");
  assert.equal(names.at(-2), "tag");
  assert.equal(names.at(-1), "attributes");
  const tag = field.fields.find((f) => f.name === "tag");
  assert.equal(tag.required, false);
  assert.equal(tag.default, undefined);
  assert.ok(tag.options.length >= 10);
  const cls = field.fields.find((f) => f.name === "class");
  assert.equal(cls.widget, "string");
  const attrs = field.fields.find((f) => f.name === "attributes");
  assert.equal(attrs.widget, "string");
});

test("commonAttributesField: name/label overrides + withTag false", () => {
  const flat = commonAttributesField({
    name: "sectionWrapper",
    label: "Section — Styles & Attributes",
  });
  assert.equal(flat.name, "sectionWrapper");
  assert.equal(flat.label, "Section — Styles & Attributes");

  const noTag = commonAttributesField({ withTag: false });
  assert.ok(!noTag.fields.some((f) => f.name === "tag"));
  assert.ok(noTag.fields.some((f) => f.name === "attributes"));
});

test("utilitiesField export = default commonAttributesField", () => {
  assert.equal(utilitiesField.name, "utilities");
  assert.ok(utilitiesField.fields.some((f) => f.name === "tag"));
});

test("htmlTagOptions are block-level, standalone-sane elements", () => {
  const values = htmlTagOptions.map((o) => o.value);
  for (const banned of ["details", "summary", "dialog", "main", "span", "button", "a"])
    assert.ok(!values.includes(banned), `${banned} should not be offered`);
  for (const wanted of ["div", "section", "article", "li", "ul", "figure"])
    assert.ok(values.includes(wanted), `missing ${wanted}`);
});
