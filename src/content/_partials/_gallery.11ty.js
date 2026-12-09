import { extraAttrsString } from "../../config-11ty/plugins/partialShortcodes/render-structured-section.js";

// `{% gallery %}…{% endgallery %}` wraps pre-rendered `{% image %}` markup in
// a layout element. `type` (the CMS Layout Options discriminant) selects the
// family — same layout `name`s the section editor components emit:
//   flow → _flow | switcher/fixedFluid → _twoColumns
//   grid-fluid/cluster/faux-masonry → _grid | reel → _reel
// Any other value ("layout-none", missing) renders a plain .gallery wrapper.
const LAYOUT_PARTIALS = {
  flow: "_flow",
  switcher: "_twoColumns",
  fixedFluid: "_twoColumns",
  "grid-fluid": "_grid",
  cluster: "_grid",
  "faux-masonry": "_grid",
  reel: "_reel",
};

export default async function ({
  content,
  type,
  class: className,
  tag,
  attributes,
  __cascade,
  // Tag used to wrap each media item so `> *` layout selectors get block
  // children. Consumed here — never emitted as an attribute or forwarded.
  galleryItemWrapper,
  ...attrs
}) {
  const cls = ["gallery", className].filter(Boolean).join(" ");
  // `{% image %}` output lands one element per line; wrap bare <img>
  // elements and <picture>…</picture> blocks (non-greedy — the close tag
  // can't nest, so first-close is always the right span). Items carrying
  // an explicit `wrapper=` arg arrive already wrapped (<figure>…, <div>…)
  // — their line starts with another tag, so they pass through untouched.
  const wrapTag = galleryItemWrapper || "div";
  const items = content.replace(
    /^([ \t]*)<(img\b[^\n]*|picture\b[\s\S]*?<\/picture>[^\n]*)$/gm,
    `$1<${wrapTag}><$2</${wrapTag}>`,
  );
  const partialName = LAYOUT_PARTIALS[type];
  if (!partialName) {
    return `<${tag || "div"} class="${cls}"${extraAttrsString(attrs, attributes, __cascade)}>
${items}
</${tag || "div"}>`;
  }
  // All remaining kwargs forward verbatim — each layout partial picks the
  // keys it understands (gap, columns, itemWidth, …), the rest become attrs.
  return await this.partial.call(this, partialName, {
    __cascade,
    content: items,
    type,
    ...attrs,
    class: cls,
    tag,
    attributes,
  });
}
