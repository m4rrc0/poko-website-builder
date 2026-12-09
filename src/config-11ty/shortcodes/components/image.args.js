// Pure arg→attributes computation shared by the build-time `{% image %}`
// shortcode (image.js → eleventy-img html) and the CMS preview stub
// (preview-njk.js imageStub → <img> against manifest/CMS urls). Extracted so
// the class/attr logic (aspect-ratio-*, object-[…], sizes, loading…) can't
// diverge between the site and the preview.
import { removeNullishProps } from "../../../utils/objects.js";

export function prepareImageArgs(args = {}) {
  const {
    src: srcRaw,
    alt,
    aspectRatio,
    objectPosition,
    objectFit,
    noLqip,
    width,
    title,
    loading,
    decoding,
    fetchpriority,
    sizes,
    wrapper,
    class: classNameExplicit,
    id,
    style,
    imgAttributes,
    // Other possible image arguments that could be passed through the `imgAttrs` field in the CMS or manually
    name,
    height,
    srcset,
    crossorigin,
    usemap,
    ismap,
    referrerpolicy,
    draggable,
    hidden,
    tabindex,
    contenteditable,
    dir,
    lang,
    spellcheck,
    // The rest are possibly options to pass as shortcode options
    ...opts
  } = args;

  // `data-*`/`aria-*` args are <img> attributes (asset metadata, a11y) — not
  // eleventy-img options; pull them out of `opts` so they emit on the tag.
  const dataAriaArgs = {};
  for (const key of Object.keys(opts)) {
    if (/^(?:data-|aria-)/.test(key)) {
      dataAriaArgs[key] = opts[key];
      delete opts[key];
    }
  }

  const otherArgs = removeNullishProps({
    ...dataAriaArgs,
    name,
    height,
    srcset,
    crossorigin,
    usemap,
    ismap,
    referrerpolicy,
    draggable,
    hidden,
    tabindex,
    contenteditable,
    dir,
    lang,
    spellcheck,
  });

  const wrapperTag = wrapper ? wrapper.split(" ")[0] : "";
  // TODO: Allow defining a wrapping tag??
  //
  // TODO: If we have some 'full-bleed' class on the image, we need sizes to be "100vw"?? We might want to account for a max bleed nonetheless

  const className = [
    classNameExplicit,
    imgAttributes?.class,
    aspectRatio && `aspect-ratio-${aspectRatio}`,
    objectPosition && `object-[${objectPosition.trim().replace(" ", "_")}]`,
    objectFit && `object-${objectFit} v--fit:${objectFit}`,
  ]
    .filter(Boolean)
    .join(" ");

  // Attributes destined for the <img> element — merged into
  // htmlOptions.imgAttributes by the build, emitted verbatim by the preview.
  const computedImgAttributes = removeNullishProps({
    ...(imgAttributes || {}),
    "eleventy:ignore": "",
    // No alt anywhere -> "" (decorative per HTML spec): keeps bare
    // `{% image %}` calls from hitting eleventy-img's missing-alt throw, and
    // preserves a nested imgAttributes.alt (the `alt` shorthand alone would
    // overwrite it with undefined, which removeNullishProps then strips).
    alt: alt ?? imgAttributes?.alt ?? "",
    title,
    loading,
    decoding,
    fetchpriority: fetchpriority || (loading === "eager" ? "high" : undefined),
    sizes: sizes || (width ? `${width}px` : undefined),
    class: className || undefined,
    id,
    style,
    ...otherArgs,
  });

  return {
    srcRaw,
    width,
    widths: width ? [width, width * 2] : undefined,
    fallback: width ? "smallest" : undefined,
    wrapperTag,
    aspectRatio,
    objectPosition,
    objectFit,
    noLqip,
    imgAttributes: computedImgAttributes,
    opts,
  };
}
