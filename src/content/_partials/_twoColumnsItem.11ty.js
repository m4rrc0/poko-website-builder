import { extraAttrsString } from "../../config-11ty/plugins/partialShortcodes/render-structured-section.js";

export default function ({
  content,
  class: className,
  tag,
  attributes,
  __cascade,
  ...attrs
}) {
  return `<${tag || "div"} class="cell item-two-columns ${className || ""}"${extraAttrsString(attrs, attributes, __cascade)}>
${content}
</${tag || "div"}>`;
}
