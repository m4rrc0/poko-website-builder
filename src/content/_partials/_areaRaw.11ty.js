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
  const kpAttr = keyPath ? ` data-key-path="${keyPath}.content"` : "";
  const attrStr = extraAttrsString(attrs, attributes, __cascade);
  return tag || className || attrStr || kpAttr
    ? `<${tag || "div"} class="area ${className || ""}"${attrStr}${kpAttr}>
${content}
</${tag || "div"}>`
    : content;
}
