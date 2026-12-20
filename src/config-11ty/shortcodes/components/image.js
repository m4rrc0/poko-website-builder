import Image from "@11ty/eleventy-img";
import deepmerge from "deepmerge";
import sharp from "sharp";
import {
  imageTransformOptions,
  maxWidthInPx,
} from "../../plugins/imageTransform.js";
import {
  isManifestSource,
  manifestKey,
  recordImageStats,
} from "../../image-manifest.js";
import { prepareImageArgs } from "./image.args.js";
import {
  CONTENT_DIR,
  WORKING_DIR,
  defaultLangCode,
} from "../../../../env.config.js";
import { readTextFile } from "../../../utils/runtime.js";
import { log } from "../../../utils/log/logger.js";

// ---------------------------------------------------------------------------
// Sveltia asset metadata — `.sveltia/media/<repo asset path>.json` mirrors the
// asset's repo path (with `media_libraries.default.config.metadata: true` the
// CMS keeps per-asset credit/license/alt/description/tags/focus/custom fields
// there). On `{% image %}` calls for CMS-managed sources we fill the args the
// caller didn't set — explicitly declared attributes always win.
// ---------------------------------------------------------------------------

// `/_images/x.webp` (or the fs form `_content/_images/x.webp`) ->
// `.sveltia/media/_content/_images/x.webp.json`; null for non-media sources.
export const assetMetaPath = (srcRaw) => {
  const key = manifestKey(srcRaw);
  return key ? `.sveltia/media/${CONTENT_DIR}${key}.json` : null;
};

// Parsed metadata object, or null. ENOENT is the common case (most assets have
// no metadata file) — anything else is unexpected and gets a warnOnce.
export const readAssetMetadata = (metaPath) =>
  readTextFile(metaPath)
    .then((text) => JSON.parse(text))
    .catch((e) => {
      if (e?.code !== "ENOENT") {
        log.warnOnce(
          `img:meta:${metaPath}`,
          "img",
          "img.meta.error",
          `metadata read failed for ${metaPath}: ${e?.message}`,
        );
      }
      return null;
    });

// Locale-keyed value (`{ en:…, _default:… }`) or plain string -> string for
// the current lang, falling back to _default then the first declared value.
export const localized = (v, lang) =>
  typeof v === "string" ? v : v?.[lang] ?? v?._default ?? Object.values(v ?? {})[0];

// metadata JSON -> shortcode args, fill-only: a key is set only when absent
// from `args` AND `args.imgAttributes` (explicit attributes always win,
// including `alt=""` to deliberately blank it). Non-img keys are emitted as
// `data-*` (credit/license/source/tags/custom `fields.*`).
export const applyAssetMeta = (args, meta, lang) => {
  const fill = { ...args };
  const set = (key, value) => {
    if (
      value !== undefined &&
      value !== null &&
      fill[key] === undefined &&
      fill.imgAttributes?.[key] === undefined
    ) {
      fill[key] = value;
    }
  };
  set("alt", localized(meta?.alt, lang));
  set(
    "objectPosition",
    meta?.focus && Number.isFinite(meta.focus.x) && Number.isFinite(meta.focus.y)
      ? `${meta.focus.x}% ${meta.focus.y}%`
      : undefined,
  );
  set("data-credit", meta?.credit);
  set("data-license-name", meta?.license?.name);
  set("data-license-url", meta?.license?.url);
  set("data-description", localized(meta?.description, lang));
  set("data-source-service", meta?.source?.service);
  set("data-source-id", meta?.source?.id);
  set("data-source-url", meta?.source?.url);
  if (Array.isArray(meta?.tags) && meta.tags.length) {
    set("data-tags", JSON.stringify(meta.tags));
  }
  // attr *names* aren't escaped (values are) — a fields key like
  // `x" onclick="…` would inject markup, so skip unsafe attribute names.
  for (const [name, value] of Object.entries(meta?.fields ?? {})) {
    if (!SAFE_FIELD_NAME.test(name)) {
      log.warnOnce(
        `img:meta:field:${name}`,
        "img",
        "img.meta.field",
        `skipped invalid metadata field name "${name}"`,
      );
      continue;
    }
    set(
      `data-field-${name}`,
      value != null && typeof value === "object"
        ? localized(value, lang)
        : value == null
          ? undefined
          : String(value),
    );
  }
  return fill;
};

const SAFE_FIELD_NAME = /^[a-zA-Z0-9_-]+$/;

// ---------------------------------------------------------------------------
// LQIP (Low-Quality Image Placeholder) — implements the technique from
// https://csswizardry.com/2023/09/the-ultimate-lqip-lcp-technique/
//
// For every generated image WITHOUT an alpha channel we paint a placeholder
// through `background-image` on the <img> — it shows while the real source
// loads, then gets covered by it:
//
//   every opaque image:  background: <tiny inline base64 webp>
//   loading="eager":     background: <LCP-grade lqip>, <tiny base64>
//                        + <link rel="preload" as="image" fetchpriority="high">
//                        pushed into the page's `html`/`head` bundle, and
//                        fetchpriority="high" removed from the <img> (the
//                        hi-res must not race the LQIP).
//
// The eager layer is sized to the display box width (never upscaled, >= 0.055
// bits per displayed pixel — the LCP spec floor is 0.05) so Chrome keeps it as
// the LCP candidate and ignores the same-size hi-res arriving later. The LQIP
// keeps the source aspect ratio — `background-size` + `background-position`
// crop/position it inside the box exactly like `object-fit`/`object-position`
// do on the <img>.
//
// Derivatives ride the eleventy-img pipeline (dryRun buffers + real writes);
// the only raw sharp call left is the `metadata()` read for `hasAlpha` —
// eleventy-img keeps it internal (it only feeds its `formatFiltering`
// option). Opt out per image with `noLqip` / `data-no-lqip`.
// ---------------------------------------------------------------------------
const TINY_WIDTH = 16;
const TINY_QUALITY = 40;
const LQIP_QUALITY = 15;
const BPP_TARGET = 0.055; // bits per displayed pixel (0.05 spec floor + buffer)
const FIT_TO_BG_SIZE = {
  cover: "cover",
  contain: "contain",
  fill: "100% 100%",
  none: "auto",
  "scale-down": "auto",
};

const lastEmittedFile = (stats) => {
  const lastFormat = Object.keys(stats).pop();
  return stats[lastFormat]?.[stats[lastFormat].length - 1];
};

// src -> tiny inline webp data URI via the pipeline (dryRun: buffer, no write)
// Exported for the youtube-facade plugin (poster background layers).
const tinyCache = new Map();
export const tinyDataUri = (src) => {
  if (!tinyCache.has(src)) {
    tinyCache.set(
      src,
      Image(src, {
        ...imageTransformOptions,
        dryRun: true,
        widths: [TINY_WIDTH],
        formats: ["webp"],
        sharpWebpOptions: { quality: TINY_QUALITY },
      }).then(
        (stats) =>
          stats?.webp?.[0]?.buffer &&
          `data:image/webp;base64,${stats.webp[0].buffer.toString("base64")}`,
      ),
    );
  }
  return tinyCache.get(src);
};

// (src, displayW, displayH) -> emitted lqip url, generated and cached by the
// same pipeline as the responsive variants (filenameFormat keeps it out of
// real variant filenames). If the q15 output sits under the bpp floor it is
// regenerated at q40 before anything is written to disk.
const lqipCache = new Map();
export const ensureLqip = (src, displayW, displayH) => {
  const key = `${src}|${displayW}|${displayH}`;
  if (!lqipCache.has(key)) {
    lqipCache.set(
      key,
      (async () => {
        const base = {
          ...imageTransformOptions,
          widths: [displayW],
          formats: ["webp"],
          filenameFormat: (id, s, w, fmt) =>
            `${id}-lqip-${w}w-${displayH}h.${fmt}`,
        };
        const draft = await Image(src, {
          ...base,
          dryRun: true,
          sharpWebpOptions: { quality: LQIP_QUALITY },
        });
        const draftSize = draft?.webp?.[0]?.size;
        const floor = (displayW * displayH * BPP_TARGET) / 8; // bytes
        const quality =
          draftSize != null && draftSize < floor ? 40 : LQIP_QUALITY;
        const stats = await Image(src, {
          ...base,
          sharpWebpOptions: { quality },
        });
        return stats?.webp?.[0]?.url || null;
      })(),
    );
  }
  return lqipCache.get(key);
};

// Multi-layer `background-*` shorthand for the two-layer LQIP technique.
// Exported for the youtube-facade plugin (poster layers on <lite-youtube>).
export const bgCssFor = (layers, position, size) =>
  `background-image:${layers.map((u) => `url('${u}')`).join(",")};` +
  `background-position:${layers.map(() => position).join(",")};` +
  `background-size:${layers.map(() => size).join(",")};` +
  `background-repeat:${layers.map(() => "no-repeat").join(",")}`;

// Largest pixel width the `sizes` attr allows — the pipeline's own estimate
// of the display box (`(max-width: Npx) 100vw, Npx`, `Npx`, ...).
const sizesUpperBound = (sizes) => {
  const px = [...(sizes || "").matchAll(/(\d+)\s*px/g)].map((m) =>
    parseInt(m[1]),
  );
  return px.length ? Math.min(Math.max(...px), maxWidthInPx) : 0;
};

// "4/3" | "1.6180/1" | "2.39" -> 1.333… | 1.618 | 2.39
const parseAspectRatio = (ar) => {
  if (ar == null) return null;
  const [n, d = "1"] = String(ar).split("/");
  const ratio = parseFloat(n) / parseFloat(d);
  return Number.isFinite(ratio) && ratio > 0 ? ratio : null;
};

// The `html` bundle manager, wired once from eleventy.config.js so eager-image
// preload links can be pushed into the page's `head` bucket.
let bundleManagers = null;
let eleventyConfigRef = null;
export function wireLqipBundleManager(eleventyConfig) {
  bundleManagers = eleventyConfig.getBundleManagers?.() || null;
  // eleventy-img only logs Processing/optimized messages when the per-call
  // options carry eleventyConfig — shortcode calls don't get it implicitly.
  eleventyConfigRef = eleventyConfig;
}

// Non-enumerable so deepmerge/attrs consumers never see it — eleventy-img
// reads opts.eleventyConfig directly to wire its BuildLogger (img.error on
// failure, img.done on success). Shared by every direct Image() call site.
export const attachEleventyConfig = (options) => {
  if (eleventyConfigRef) {
    Object.defineProperty(options, "eleventyConfig", {
      value: eleventyConfigRef,
      enumerable: false,
    });
  }
  return options;
};

// Serialize `Image.generateObject()`'s tree ({img:{…}} or
// {picture:{@children:[{source:{…}},{img:{…}}]}}). eleventy-img's own
// mapObjectToHTML escapes only `alt` — data-* values (credit HTML, tags
// JSON, …) would be emitted raw — so we escape every attribute value here.
// Inline output only: stock also supports whitespaceMode:"block" (indented
// lines) but nothing in the pipeline sets it — re-add if ever needed.
const CHILDREN_KEY = "@children";

const escapeAttr = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const tagHtml = (name, attrs = {}) => {
  const pairs = Object.entries(attrs)
    .filter(([key]) => key !== CHILDREN_KEY)
    .map(([key, value]) => `${key}="${escapeAttr(value)}"`)
    .join(" ");
  return `<${name}${pairs ? ` ${pairs}` : ""}>`;
};

export const objectToHtml = (tree) => {
  const out = [];
  for (const [tag, attrs] of Object.entries(tree)) {
    out.push(tagHtml(tag, attrs));
    const children = attrs[CHILDREN_KEY];
    if (Array.isArray(children)) {
      for (const child of children) {
        const [childTag, childAttrs] = Object.entries(child)[0];
        out.push(tagHtml(childTag, childAttrs));
      }
      out.push(`</${tag}>`);
    }
  }
  return out.join("");
};

export async function image(args) {
  // Sveltia asset metadata fills attributes the caller didn't set — explicit
  // shortcode args (and `imgAttributes`) always win.
  const metaPath = isManifestSource(args?.src) ? assetMetaPath(args.src) : null;
  if (metaPath) {
    const meta = await readAssetMetadata(metaPath);
    if (meta) {
      args = applyAssetMeta(
        args,
        meta,
        this?.ctx?.lang || this?.page?.lang || defaultLangCode,
      );
    }
  }

  // Shared with the CMS preview stub (preview-njk.js) — the pure arg→attrs
  // computation lives in ./image.args.js so they can't diverge.
  const {
    srcRaw,
    width,
    widths,
    fallback,
    wrapperTag,
    aspectRatio,
    objectPosition,
    objectFit,
    noLqip,
    imgAttributes,
    opts,
  } = prepareImageArgs(args);

  // prepareImageArgs defaults a missing alt to "" (decorative) — surface it
  // once per src so forgotten alts stay findable at POKO_LOG_LEVEL=info
  // without breaking the build.
  if (args?.alt === undefined && args?.imgAttributes?.alt === undefined) {
    log.infoOnce(
      `img:alt:${srcRaw}`,
      "img",
      "img.alt.default",
      `no alt for ${srcRaw} — emitting alt="" (decorative)`,
    );
  }

  const options = deepmerge.all(
    [
      imageTransformOptions,
      {
        returnType: "json",
        ...(widths && { widths }),
        htmlOptions: {
          imgAttributes,
          ...(fallback && { fallback }),
        },
      },
      opts,
    ],
    { arrayMerge: (destinationArray, sourceArray, options) => sourceArray },
  );

  if (!srcRaw) {
    return "<div>Please provide an image source</div>";
  }
  const src = srcRaw.startsWith("/")
    ? `${WORKING_DIR}/${srcRaw}`.replace(/\/+/g, "/")
    : srcRaw;
  attachEleventyConfig(options);
  // Input/read failures resolve undefined (logged via img.error), but
  // resize failures reject regardless of failOnError — eleventy-img's queue
  // catch never sees them (un-awaited return). Log + degrade to plain <img>.
  let stats;
  try {
    stats = await Image(src, options);
  } catch (e) {
    log.error("img", "img.error", `${e?.message} (via ${srcRaw})`);
  }
  if (!stats) {
    const img = objectToHtml({ img: { src: srcRaw, ...imgAttributes } });
    return wrapperTag ? `<${wrapperTag}>${img}</${wrapperTag}>` : img;
  }
  // Resolve the <img>/<picture> structure with eleventy-img's own generator
  // (lowsrc/srcset/sizes/fallback); objectToHtml serializes it below.
  const tree = Image.generateObject(stats, {}, {}, {
    htmlOptions: options.htmlOptions,
  });
  // CMS preview manifest — key by the CMS-facing path (`/_images/…`).
  if (isManifestSource(srcRaw)) {
    try {
      recordImageStats(srcRaw, Image.statsSync(src, options));
    } catch (e) {
      log.warnOnce(
        `img:manifest:${srcRaw}`,
        "img",
        "img.manifest.error",
        `stats failed for ${srcRaw}: ${e?.message}`,
      );
    }
  }

  // ---------------- LQIP decoration (opaque images only) ----------------
  const imgNode =
    tree.img ?? tree.picture?.[CHILDREN_KEY]?.find((child) => child.img)?.img;
  const skipLqip =
    Boolean(noLqip) ||
    Boolean(args?.["data-no-lqip"]) ||
    /\bbackground(?:-[a-z]+)?\s*:/i.test(imgAttributes?.style || "");
  if (imgNode && !skipLqip) {
    try {
      const emitted = lastEmittedFile(Image.statsSync(src, options));
      // Alpha comes from the emitted file's own metadata (the file the
      // browser actually loads): sharp metadata is the one raw call we need.
      const meta = emitted?.outputPath
        ? await sharp(emitted.outputPath).metadata()
        : null;
      if (meta && meta.format !== "svg" && !meta.hasAlpha) {
        const tiny = await tinyDataUri(src);
        if (!tiny) throw new Error("no tiny placeholder buffer");
        const position = (objectPosition || "center").trim();
        const size = FIT_TO_BG_SIZE[objectFit] || "cover";
        const layers = [tiny];
        let preloadUrl = null;

        if ((imgAttributes?.loading || "").toLowerCase() === "eager") {
          // The LQIP must never be upscaled: aim at the display box. `sizes`
          // encodes the width for fluid images, width/height args are
          // proportional fallbacks, natural dims the last resort.
          const w = parseInt(width) || 0;
          const h = parseInt(args?.height) || 0;
          const displayW = Math.round(
            sizesUpperBound(imgAttributes?.sizes) ||
              w ||
              Math.min(meta.width, maxWidthInPx),
          );
          // Box height is only needed for the bpp floor — the LQIP keeps the
          // source ratio and CSS (`background-size`) does the cropping.
          const ar =
            parseAspectRatio(aspectRatio) ||
            (h && w ? w / h : meta.width / meta.height);
          const displayH = Math.max(1, Math.round(displayW / ar));
          preloadUrl = await ensureLqip(src, displayW, displayH);
          if (preloadUrl) layers.unshift(preloadUrl);
        }

        const bg = bgCssFor(layers, position, size);
        imgNode.style = imgNode.style
          ? `${imgNode.style.replace(/\s*;?\s*$/, "")};${bg}`
          : bg;
        if (preloadUrl !== null) delete imgNode.fetchpriority;
        if (preloadUrl && bundleManagers?.html && this?.page?.url) {
          bundleManagers.html.addToPage(
            this.page.url,
            `<link rel="preload" as="image" href="${preloadUrl}" fetchpriority="high">`,
            "head",
          );
        }
      }
    } catch (e) {
      log.warnOnce(
        `img:lqip:${srcRaw}`,
        "img",
        "img.lqip.skipped",
        `[lqip] skipped ${srcRaw}: ${e?.message}`,
      );
    }
  }

  // `width` rewrites w-descriptors to x-descriptors — on the tree's srcset
  // attrs so a serialized data-* value containing e.g. "400w" can't corrupt.
  if (width) {
    const srcsetNodes = [
      imgNode,
      ...(tree.picture?.[CHILDREN_KEY] ?? []).map((child) => child.source),
    ];
    for (const node of srcsetNodes) {
      if (node?.srcset) {
        node.srcset = node.srcset
          .replace(`${width}w`, "1x")
          .replace(`${width * 2}w`, "2x");
      }
    }
  }

  const html = objectToHtml(tree);

  // return `<p>${html}</p>`;
  return wrapperTag && html ? `<${wrapperTag}>${html}</${wrapperTag}>` : html;
}
