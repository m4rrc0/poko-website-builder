import { test, describe } from "node:test";
import assert from "node:assert/strict";
import MarkdownIt from "markdown-it";
import { setupLinkify } from "./markdown-linkify.js";

const makeMd = () => setupLinkify(new MarkdownIt({ html: true }));
const OBF_HREF = "&#x6D;&#x61;&#x69;lto&#x3A;";

describe("setupLinkify", () => {
  test("bare emails linkify with obfuscated href and decoy inner", () => {
    const html = makeMd().render("Mail me at foo@bar.com please.");
    assert.match(html, new RegExp(`<a href="${OBF_HREF}`));
    assert.ok(html.includes("foo@bar.<b>foo.</b>com"));
    assert.ok(!html.includes('href="mailto:'));
    assert.ok(!html.includes(">foo@bar.com<"));
  });

  test("schemed urls linkify untouched", () => {
    const html = makeMd().render("See https://example.com/a?b=1 now.");
    assert.ok(
      html.includes('<a href="https://example.com/a?b=1">https://example.com/a?b=1</a>'),
    );
  });

  test("bare domains do not linkify (fuzzyLink off)", () => {
    const html = makeMd().render("Visit www.example.com or example.com.");
    assert.ok(!html.includes("<a "));
  });

  test("labelled mailto links keep their label, obfuscate the href", () => {
    const html = makeMd().render("[Write us](mailto:hello@poko.dev)");
    assert.match(html, new RegExp(`<a href="${OBF_HREF}`));
    assert.ok(html.includes(">Write us</a>"));
    assert.ok(!html.includes('href="mailto:'));
  });

  test("mailto query params survive into the obfuscated href", () => {
    const html = makeMd().render("[Mail](mailto:a@b.c?subject=Hi%20there)");
    assert.ok(html.includes("?subject=Hi%20there"));
  });

  test("label matching the address gets the decoy inner too", () => {
    const html = makeMd().render("[a@b.c](mailto:a@b.c)");
    assert.ok(html.includes("a@b.<b>foo.</b>c"));
  });

  test("mailto scheme matching is case-insensitive", () => {
    const html = makeMd().render("[x](MAILTO:a@b.c)");
    assert.match(html, new RegExp(`<a href="${OBF_HREF}`));
    assert.ok(!html.includes('href="MAILTO:'));
  });

  test("regular markdown links are untouched", () => {
    const html = makeMd().render("[site](https://x.io)");
    assert.ok(html.includes('<a href="https://x.io">site</a>'));
  });
});
