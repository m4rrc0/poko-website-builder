import { extraAttrsString } from "../../config-11ty/plugins/partialShortcodes/render-structured-section.js";

// `{% details "Summary" %}…{% enddetails %}` — the disclosure element
// (`summary="…"` kwarg is equivalent). The summary renders as inline
// markdown (the block-level <p> is stripped); `open` and further kwargs
// land on the element via extraAttrsString. `accordionName` groups sibling
// <details> into a native exclusive accordion — emitted as `name="…"`;
// `_accordion` stamps it too, and a hand-set `name=` is left alone there.
// (`accordionName`, not `name`: the cascade injects a page-level `name` into
// partial props — destructuring `name` would leak `name="Test Page"`.)
// `tag` wraps the content below the summary (`<tag>content</tag>` —
// padding/animation hooks); consumed here, never emitted as an attribute.
export default async function ({
  content,
  summary,
  accordionName,
  tag,
  attributes,
  __cascade,
  ...attrs
}) {
  const rendered = summary
    ? await this.renderTemplate.call(this, summary, "njk,md", {
        ...__cascade,
      })
    : "";
  const summaryHtml = rendered
    ? `<summary>${rendered.trim().replace(/^<p>([\s\S]*)<\/p>$/, "$1")}</summary>`
    : "";
  const nameAttr =
    typeof accordionName === "string" && accordionName ? ` name="${accordionName}"` : "";
  const body = tag ? `<${tag}>${content}</${tag}>` : content;
  return `<details${nameAttr}${extraAttrsString(attrs, attributes, __cascade)}>${summaryHtml}

${body}
</details>`;
}
