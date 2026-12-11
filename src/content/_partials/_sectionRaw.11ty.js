import { extraAttrsString } from "../../config-11ty/plugins/partialShortcodes/render-structured-section.js";

export default async function ({
  content,
  tag,
  class: className,
  attributes,
  __cascade,
  "data-key-path": keyPath,
  ...attrs
}) {
  // CMS preview: the block IS the entry's `content` field — target it, not
  // the section item (also forces the wrapper since bare text can't mark).
  const kpAttr = keyPath ? ` data-key-path="${keyPath}.content"` : "";
  const attrStr = extraAttrsString(attrs, attributes, __cascade);
  return tag || className || attrStr || kpAttr
    ? `<${tag || "section"} class="section-raw ${className || ""}"${attrStr}${kpAttr}>
${content}
</${tag || "section"}>`
    : content;
}
