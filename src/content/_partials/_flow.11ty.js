import { extraAttrsString } from "../../config-11ty/plugins/partialShortcodes/render-structured-section.js";

export default function ({
  content,
  type,
  gap,
  recursive,
  class: className,
  tag,
  attributes,
  __cascade,
  ...attrs
}) {
  const styles = { "--flow-space": gap };
  let styleStr = Object.entries(styles)
    .filter(([_, value]) => value)
    .map(([key, value]) => `${key}: ${value};`)
    .join(" ");
  styleStr = styleStr ? `style="${styleStr}"` : "";

  return `<${tag || "div"} class="layout area main list-flow ${type || "flow"} ${recursive ? "recursive" : ""} ${className || ""}" ${styleStr}${extraAttrsString(attrs, attributes, __cascade)}>
${content}
</${tag || "div"}>`;
}
