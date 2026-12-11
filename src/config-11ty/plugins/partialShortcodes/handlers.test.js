/**
 * `withSectionsAppended` — the auto-placement rule shared by the build
 * preprocessor (index.js) and the CMS preview (preview-runtime.js): frontmatter
 * `sections` render after the body unless the body already places
 * `{% sections %}`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { withSectionsAppended } from "./handlers.js";

test("appends the tag when the body does not place it", () => {
  const out = withSectionsAppended("# Hi\n", [{ type: "sectionRaw" }]);
  assert.equal(out, "# Hi\n\n{% sections %}{% endsections %}\n");
});

test("a body already placing the tag is returned unchanged", () => {
  for (const src of [
    "# Hi\n{% sections %}{% endsections %}\n",
    "# Hi\n{%sections%}x{%endsections%}",
    "# Hi\n{% sections foo=\"bar\" %}{% endsections %}",
    "# Hi\n{%   sections   %}{% endsections %}",
  ]) {
    assert.equal(withSectionsAppended(src, [{ type: "sectionRaw" }]), src);
  }
});

test("missing, empty or non-array sections leave content unchanged", () => {
  const src = "# Hi\n";
  assert.equal(withSectionsAppended(src, undefined), src);
  assert.equal(withSectionsAppended(src, null), src);
  assert.equal(withSectionsAppended(src, []), src);
  assert.equal(withSectionsAppended(src, { type: "sectionRaw" }), src);
  assert.equal(withSectionsAppended(src, "nope"), src);
});

test("non-string content behaves as an empty body", () => {
  assert.equal(
    withSectionsAppended(undefined, [{ type: "sectionRaw" }]),
    "\n\n{% sections %}{% endsections %}\n",
  );
});

test("a lone end tag does not count as placed", () => {
  const out = withSectionsAppended("x\n{% endsections %}\n", [
    { type: "sectionRaw" },
  ]);
  assert.match(out, /{% sections %}{% endsections %}\n$/);
});

test("tag-like text in a comment counts as placed (documented limitation)", () => {
  const src = "{# {% sections %} #}\n";
  assert.equal(withSectionsAppended(src, [{ type: "sectionRaw" }]), src);
});
