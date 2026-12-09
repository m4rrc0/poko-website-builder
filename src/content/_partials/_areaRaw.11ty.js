import { extraAttrsString } from "../../config-11ty/plugins/partialShortcodes/render-structured-section.js";

export default async function ({
  content,
  tag,
  class: className,
  attributes,
  __cascade,
  ...attrs
}) {
  const attrStr = extraAttrsString(attrs, attributes, __cascade);
  return tag || className || attrStr
    ? `<${tag || "div"} class="area ${className || ""}"${attrStr}>
${content}
</${tag || "div"}>`
    : content;
}
