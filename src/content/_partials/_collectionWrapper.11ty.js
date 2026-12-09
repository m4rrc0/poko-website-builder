import { extraAttrsString } from "../../config-11ty/plugins/partialShortcodes/render-structured-section.js";

export default async function ({
  style,
  class: className,
  tag,
  content,
  attributes,
  __cascade,
  ...attrs
}) {
  const styleStr = style ? `style="${style}"` : "";

  return `<${tag || "div"} class="${className}" ${styleStr}${extraAttrsString(attrs, attributes, __cascade)}>
${content}
</${tag || "div"}>`;
}
