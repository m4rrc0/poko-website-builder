import { extraAttrsString } from "../../config-11ty/plugins/partialShortcodes/render-structured-section.js";

// `{% accordion %}…{% endaccordion %}` wraps pre-rendered `{% details %}`
// markup. Exclusive-accordion behavior is native HTML — sibling <details>
// sharing a `name` are mutually exclusive — so when `accordionName` is given
// (`{% accordion "faq" %}` works too), every <details> without its own
// `name=` gets stamped with it. No `accordionName` → non-exclusive group.
// (`accordionName`, not `name`: the cascade injects a page-level `name` into
// partial props — destructuring `name` would leak `name="Test Page"`.)
// The wrapper element is optional: with no `tag`, `class` or extra attrs
// the children stream through bare, like `_gallery`'s plain path.
export default async function ({
  content,
  accordionName,
  tag,
  class: className,
  attributes,
  __cascade,
  ...attrs
}) {
  const named =
    typeof accordionName === "string" && accordionName
      ? (typeof content === "string" ? content : "").replace(
          /<details\b(?![^>]*\bname\s*=)/g,
          `<details name="${accordionName}"`,
        )
      : content;
  const extra = extraAttrsString(attrs, attributes, __cascade);
  if (!tag && !className && !extra) return named;
  const cls = ["accordion", className].filter(Boolean).join(" ");
  return `<${tag || "div"} class="${cls}"${extra}>
${named}
</${tag || "div"}>`;
}
