import { extraAttrsString } from "../../config-11ty/plugins/partialShortcodes/render-structured-section.js";

export default async function ({
  content,
  tag,
  class: className,
  attributes,
  __cascade,
  ...attrs
}) {
  return `<${tag || "div"} class="${className || ""}"${extraAttrsString(attrs, attributes, __cascade)}>
${content}
</${tag || "div"}>`;
}
