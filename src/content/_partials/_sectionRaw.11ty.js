import {
  extraAttrsString,
  mergedClass,
} from "../../config-11ty/plugins/partialShortcodes/render-structured-section.js";

export default async function ({
  content,
  tag,
  class: className,
  attributes,
  sectionWrapper,
  __cascade,
  "data-key-path": keyPath,
  ...attrs
}) {
  // `sectionWrapper` styles apply to the section element itself — flat shape
  // + legacy nested `sectionWrapper.utilities`, same read as
  // renderStructuredSection.
  const {
    class: swClass,
    tag: swTag,
    attributes: swAttributes,
    utilities: swUtils,
    ...swGroups
  } = sectionWrapper || {};
  const merged = mergedClass({
    class: [className, swClass].filter(Boolean).join(" "),
    utilities: { ...swGroups, ...(swUtils || {}) },
  });
  const elTag = swTag ?? tag;
  const attrStr = extraAttrsString(
    attrs,
    [swAttributes, attributes].filter(Boolean).join(" ") || undefined,
    __cascade,
  );

  // CMS preview: the block IS the entry's `content` field — target it, not
  // the section item (also forces the wrapper since bare text can't mark).
  const kpAttr = keyPath ? ` data-key-path="${keyPath}.content"` : "";
  return elTag || merged || attrStr || kpAttr
    ? `<${elTag || "section"} class="section-raw ${merged}"${attrStr}${kpAttr}>
${content}
</${elTag || "section"}>`
    : content;
}
