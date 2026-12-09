import path from "node:path";
import fs from "node:fs";
import yaml from "js-yaml";
import fglob from "fast-glob";
import { log } from "./src/utils/log/logger.js";
// import { fileURLToPath } from "node:url";
// import Nunjucks from "nunjucks";
import { transform as lightningTransform } from "lightningcss";

// -------- Plugins External
import directoryOutputPlugin from "@11ty/eleventy-plugin-directory-output";
import {
  RenderPlugin,
  IdAttributePlugin,
  I18nPlugin,
  HtmlBasePlugin,
} from "@11ty/eleventy";
import Fetch from "@11ty/eleventy-fetch";
import { eleventyImageTransformPlugin } from "@11ty/eleventy-img";
import pluginWebc from "@11ty/eleventy-plugin-webc";
import eleventyNavigationPlugin from "@11ty/eleventy-navigation";
import pluginRobotsTxt from "eleventy-plugin-robotstxt";
import pluginSitemap from "@quasibit/eleventy-plugin-sitemap";
import pluginIcons from "eleventy-plugin-icons";
import pluginCodeblocks from "@code-blocks/eleventy-plugin";
import pluginCodeBlocksCharts from "@code-blocks/charts";
import privateEmbed from "./src/config-11ty/plugins/private-embed/index.js";

// -------- Plugins Internal
import { imageTransformOptions } from "./src/config-11ty/plugins/imageTransform.js";
import yamlData from "./src/config-11ty/plugins/yamlData/index.js";
import cmsConfigPlugin from "./src/config-11ty/plugins/cms-config/index.js";
import autoCollections from "./src/config-11ty/plugins/auto-collections/index.js";
import htmlClassesTransform from "./src/config-11ty/plugins/html-classes-transform/index.js";
import ioElementsTransform from "./src/config-11ty/plugins/io-elements-transform/index.js";
import populateInputDir from "./src/config-11ty/plugins/populateInputDir/index.js";
import partialsPlugin from "./src/config-11ty/plugins/partials/index.js";
import partialShortcodesPlugin from "./src/config-11ty/plugins/partialShortcodes/index.js";
import faviconsPlugin from "./src/config-11ty/plugins/favicons/index.js";
import buildExternalCSS from "./src/config-11ty/plugins/buildExternalCSS/index.js";
import ctxCss from "./src/config-11ty/plugins/ctxCss/index.js";
import ctxCssPlugin from "./src/config-11ty/plugins/ctx-css/index.js";
import pluginUnoCSS from "./src/config-11ty/plugins/plugin-eleventy-unocss/index.js";
import customRenderersPlugin from "./src/config-11ty/plugins/customRenderers/index.js";
// import keystaticPassthroughFiles from './src/config-11ty/plugins/keystaticPassthroughFiles/index.js';
// -------- Plugins Markdown
import markdownItContainer from "markdown-it-container";
// import { container as markdownItContainer } from "@mdit/plugin-container"
import markdownItMark from "markdown-it-mark";
import markdownItLinkAttributes from "markdown-it-link-attributes";
import markdownItAttrs from "markdown-it-attrs";
import markdownItBracketedSpans from "markdown-it-bracketed-spans";
import {
  mdSemanticContainerTags,
  mdPlainContainerNames,
  mRCTOptions,
} from "./src/config-11ty/markdown-containers.js";
// -------- Env Variables
import * as envConf from "./env.config.js";
import { enginePath, dependencyEnginePath } from "./src/utils/paths.js";
import { langCodeForPage } from "./src/utils/languages.js";
import {
  recordIconUse,
  setIconSources,
} from "./src/config-11ty/icon-manifest.js";
import {
  CMS_IMPORT,
  ELEVENTY_RUN_MODE,
  BUILD_LEVEL,
  MINIFY,
  WORKING_DIR,
  WORKING_DIR_ABSOLUTE,
  CONTENT_DIR,
  // SRC_DIR_FROM_WORKING_DIR,
  IMAGE_CACHE_DIR,
  IMAGES_OUTPUT_DIR,
  ICONS_DIR,
  PARTIALS_DIR,
  LAYOUTS_DIR,
  OUTPUT_DIR,
  FILES_OUTPUT_DIR,
  BASE_URL,
  PROD_URL,
  WEBSITE_PATH_PREFIX,
  SITE_NAME,
  POKO_THEME,
  statusesToUnrender,
  allLanguages,
  languages,
  defaultLanguage,
  defaultLangCode,
  unrenderedLanguages,
  brandConfig,
  hasUserEditorComponents,
  hasUserFieldTypes,
  inlineAllStyles,
  brandStyles,
  fontPreloadTags,
  fontPreloadTagsReady,
  userHtmlClasses,
} from "./env.config.js";
import eleventyComputed from "./src/data/eleventyComputed.js";
import ldWebSite from "./src/data/structured-data/ldWebSite.js";
import { poko } from "./src/data/poko.js";

const env = { ...envConf.default, ...envConf };
delete env.default;

// Eleventy Config
import {
  glob as globFilter,
  toISOString,
  formatDate,
  dateToSlug,
  toLocaleString,
  formatDateLocalized,
  slugifyPath,
  locale_url,
  locale_links,
  tagLabel,
  filterCollection,
  join,
  first,
  last,
  randomFilter,
  sortCollection,
  asc,
  desc,
  ogImageSrc,
  image as imageFilter,
  imgStats,
  emailLink,
  email,
  htmlAttrs,
  htmlImgAttrs,
  ioAttr,
} from "./src/config-11ty/filters/index.js";
import {
  newLine,
  htmlLineBreak,
  fetchFile as fetchFileShortcode,
  linkPaired as linkPairedShortcode,
  buttonPaired as buttonPairedShortcode,
  link as linkShortcode,
  button as buttonShortcode,
  image,
  wireLqipBundleManager,
  gallery,
  wrapper,
} from "./src/config-11ty/shortcodes/index.js";
// import { ogImageSelected } from "./src/config-11ty/shortcodes/index.js";

// Full env snapshot is emitted by env.config.js through the log facade at
// POKO_LOG_LEVEL=debug (allowlisted, secret-free).

function shouldNotRender(data) {
  // This excludes files whose path contains a `.` or a `_` directly after a `/`
  if (
    /(?:^|\/)_/.test(data.page.filePathStem) ||
    /(?:^|\/)\./.test(data.page.filePathStem)
  ) {
    return true;
  }
  for (const lang of unrenderedLanguages) {
    if (data.page.filePathStem.startsWith(`/${lang}`)) {
      return true;
    }
  }
  if (data.status && statusesToUnrender.includes(data.status)) {
    return true;
  }
  return false;
}

// mdSemanticContainerTags / mdPlainContainerNames / mRCTOptions live in
// src/config-11ty/markdown-containers.js so the CMS preview can share them.

const simpleIconsDir = dependencyEnginePath("simple-icons", "icons");
const tablerOutlineDir = dependencyEnginePath("@tabler/icons", "icons/outline");
const tablerFilledDir = dependencyEnginePath("@tabler/icons", "icons/filled");

const iconSources = [
  {
    name: "simple",
    path: simpleIconsDir,
    default: true,
  },
  {
    name: "tabler",
    path: tablerOutlineDir,
  },
  {
    name: "tablerOutline",
    path: tablerOutlineDir,
  },
  {
    name: "tablerFilled",
    path: tablerFilledDir,
  },
].filter((source) => Boolean(source.path));

function globIcons(pattern) {
  return pattern ? fglob.globSync(pattern) : [];
}

const simple = globIcons(simpleIconsDir && `${simpleIconsDir}/*.svg`);
const tablerOutline = globIcons(
  tablerOutlineDir && `${tablerOutlineDir}/*.svg`,
);
const tablerFilled = globIcons(tablerFilledDir && `${tablerFilledDir}/*.svg`);

const iconLists = {
  simple: simple.map((filePath) =>
    filePath.split("/").pop().replace(".svg", ""),
  ),
  tablerOutline: tablerOutline.map((filePath) =>
    filePath.split("/").pop().replace(".svg", ""),
  ),
  tablerFilled: tablerFilled.map((filePath) =>
    filePath.split("/").pop().replace(".svg", ""),
  ),
};

// CMS preview icon manifest: `icon.class` records each rendered icon, the
// build writes a bundled map of their real svg markup.
setIconSources(iconSources);

/**
 * @typedef { import("@11ty/eleventy").UserConfig } UserConfig
 */
export const config = {
  dir: {
    // input: "src/templates",
    input: WORKING_DIR, // this is probably '_content'
    // input: WORKING_DIR_ABSOLUTE,
    // TODO: I'd love to do this
    // includes: [PARTIALS_DIR, `${SRC_DIR_FROM_WORKING_DIR}/content/_partials`],
    includes: PARTIALS_DIR, // this is probably '_partials'
    layouts: LAYOUTS_DIR, // this is probably '_layouts'
    // data: "../src/data", // Directory for global data files. Default: "_data"
    // data: ["_data", path.join(SRC_DIR_FROM_WORKING_DIR, "content/_data")], // NOTE: Not possible to provide an array here
    // output: "public",
    output: OUTPUT_DIR,
  },
  templateFormats: ["md", "njk", "html", "11ty.js"],
  markdownTemplateEngine: "njk",
  htmlTemplateEngine: "njk",
  // htmlTemplateEngine: "mdoc",
  pathPrefix: WEBSITE_PATH_PREFIX,
};

export default async function (eleventyConfig) {
  // --------------------- Base Config
  // Quiet mode intentionally NOT set: the poko log facade (injected via
  // elev.logger) owns filtering by POKO_LOG_LEVEL — quiet mode would divert
  // eleventy-img progress messages to the debug() channel instead.

  eleventyConfig.setWatchThrottleWaitTime(500); // in milliseconds

  eleventyConfig.addWatchTarget(enginePath("src/config-11ty/**/*"), {
    resetConfig: true,
  });
  eleventyConfig.addWatchTarget(enginePath("src/styles/**/*.css"), {
    resetConfig: true,
  });
  eleventyConfig.addWatchTarget(enginePath("env.config.js"), {
    resetConfig: true,
  });
  eleventyConfig.addWatchTarget(enginePath("eleventy.config.js"), {
    resetConfig: true,
  });
  eleventyConfig.addWatchTarget(`${WORKING_DIR}/**/*.css`, {
    resetConfig: true,
  });
  // eleventyConfig.addWatchTarget(`${WORKING_DIR}/**/*`, { resetConfig: true });
  // eleventyConfig.watchIgnores.add(`${WORKING_DIR}/_styles/_ctx.css`);
  // eleventyConfig.setUseGitIgnore(false);

  // --------------------- Custom Nunjucks setup
  // TODO: Does this work as expected?
  // NOTE: This is a workaround because virtual templates does not work for includes

  // let nunjucksEnvironment = new Nunjucks.Environment(
  //   [
  //     new Nunjucks.FileSystemLoader(`${WORKING_DIR}/${PARTIALS_DIR}`),
  //     new Nunjucks.FileSystemLoader(`src/content/_partials`),
  //   ],
  //   {
  //     dev: true,
  //     watch: ELEVENTY_RUN_MODE !== "build",
  //   }
  // );
  // eleventyConfig.setLibrary("njk", nunjucksEnvironment);

  // --------------------- Eleventy Events
  // INFO: persisting images in cache between builds: https://github.com/11ty/eleventy-img/issues/285
  eleventyConfig.on("eleventy.after", () => {
    // Make sure directories exist
    if (fs.existsSync(IMAGE_CACHE_DIR)) {
      fs.cpSync(IMAGE_CACHE_DIR, IMAGES_OUTPUT_DIR, {
        recursive: true,
      });
    }
  });
  // eleventyConfig.on(
  //   "eleventy.before",
  //   async (/*{ directories,`src/styles/ctx/index.css` runMode, outputMode, dir, ...arg }*/) => {
  //     // 1. Read data in '_content/_data/brand.yaml'
  //     let brandConfig = {};
  //     const brandConfigPath = `${WORKING_DIR_ABSOLUTE}/_data/brand.yaml`;
  //     try {
  //       const brandConfigYaml = fs.readFileSync(brandConfigPath, "utf-8");
  //       brandConfig = yaml.load(brandConfigYaml);
  //     } catch (error) {
  //       console.warn("WARN: brandConfig.yaml not found");
  //     }
  //     // 2. If "copy ctx.css" toggle is true, copy the ctx.css file to '_content/styles' directory with the defined name
  //     const ctxOutputFilename = brandConfig?.ctxCssImport?.filename;
  //     const toggleCopyCtxCss = typeof ctxOutputFilename === "string";
  //     const ctxOutputPath = `${WORKING_DIR_ABSOLUTE}/_styles/${
  //       ctxOutputFilename || "ctx.css"
  //     }`;
  //     const ctxInputPath = `src/styles/ctx.css`;
  //     if (toggleCopyCtxCss) {
  //       // Make sure the destination folder exists
  //       const destDir = path.dirname(ctxOutputPath);
  //       if (!fs.existsSync(destDir)) {
  //         fs.mkdirSync(destDir, { recursive: true });
  //       }
  //       fs.copyFileSync(ctxInputPath, ctxOutputPath);
  //     } else {
  //       // 3. If "copy ctx.css" toggle is false, delete the ctx.css file from '_content/styles' directory
  //       try {
  //         fs.unlinkSync(ctxOutputPath);
  //       } catch (error) {
  //         console.warn(
  //           "Trying to delete ctx.css but it doesn't seem to exist. If you named the file differently, please remove it manually from the CMS or file system.",
  //         );
  //       }
  //     }
  //   },
  // );

  // --------------------- Preprocessors
  eleventyConfig.addPreprocessor("Publication Status", "*", (data, content) => {
    if (shouldNotRender(data)) {
      return false;
    }
  });

  // --------------------- Plugins Markdown
  eleventyConfig.amendLibrary("md", (mdLib) =>
    mdLib.set({
      breaks: true,
      // linkify: true // Do not do this until we implement an automatic email protection 11ty transform
    }),
  );
  eleventyConfig.amendLibrary("md", (mdLib) => {
    // Use it like this:
    // ::: section
    // :::
    for (const tag of mdSemanticContainerTags) {
      mdLib.use(markdownItContainer, tag, mRCTOptions(tag));
    }
    for (const name of mdPlainContainerNames) {
      mdLib.use(markdownItContainer, name);
    }
    mdLib
      .use(markdownItMark) // https://github.com/markdown-it/markdown-it-mark
      .use(markdownItLinkAttributes) // https://github.com/crookedneighbor/markdown-it-link-attributes
      .use(markdownItAttrs) // https://github.com/arve0/markdown-it-attrs
      .use(markdownItBracketedSpans); // https://github.com/mb21/markdown-it-bracketed-spans
  });

  // --------------------- Bundles
  eleventyConfig.addBundle("html");
  eleventyConfig.addBundle("js", {
    // Optional subfolder (relative to output directory) files will write to
    toFileDirectory: "assets/js",
    // If two identical code blocks exist in non-default buckets, they’ll be hoisted to the first bucket in common.
    hoist: true,

    // Bundle content from nodes selected by an arbitrary selector
    // e.g. "script" would bundle `<script>` content
    // Use an eleventy:ignore attribute on a node to opt-out.
    // Supported selectors: https://www.npmjs.com/package/posthtml-match-helper
    bundleHtmlContentFromSelector: "script",

    // In 11ty.js templates, having a named export of `bundle` will populate your bundles.
    bundleExportKey: "js",
    // bundleExportKey: false, // disable this feature.
  });
  eleventyConfig.addBundle("css", {
    // File extension used for bundle file output, defaults to bundle name
    outputFileExtension: "css",
    // Name of shortcode for use in templates, defaults to bundle name
    shortcodeName: "css",
    // shortcodeName: false, // disable this feature.

    // Optional subfolder (relative to output directory) files will write to
    toFileDirectory: "assets/styles",

    // Modify bundle content
    transforms: [
      async function (content) {
        let { type, page } = this;

        if (type === "css") {
          let { code, map } = lightningTransform({
            // filename: 'style.css',
            code: Buffer.from(content),
            minify: MINIFY,
            // sourceMap: true
          });

          return code;
        }
        return content;
      },
    ],

    // If two identical code blocks exist in non-default buckets, they’ll be hoisted to the first bucket in common.
    hoist: true,

    // Bundle content from nodes selected by an arbitrary selector
    // e.g. "script" would bundle `<script>` content
    // Use an eleventy:ignore attribute on a node to opt-out.
    // Supported selectors: https://www.npmjs.com/package/posthtml-match-helper
    bundleHtmlContentFromSelector: "style",

    // In 11ty.js templates, having a named export of `bundle` will populate your bundles.
    bundleExportKey: "css",
    // bundleExportKey: false, // disable this feature.
    // Examples: https://github.com/11ty/eleventy-plugin-bundle/issues/28
  });

  // --------------------- Global Data
  eleventyConfig.addGlobalData("env", { ...env });
  eleventyConfig.addGlobalData("fontServices", async () => {
    const fontsource = await Fetch("https://api.fontsource.org/v1/fonts", {
      duration: "10d",
      type: "json",
    });
    return {
      fontsource: { fonts: fontsource },
    };
  });
  eleventyConfig.addGlobalData("poko", poko);
  eleventyConfig.addGlobalData("iconLists", iconLists);
  eleventyConfig.addGlobalData("baseUrl", BASE_URL);
  eleventyConfig.addGlobalData("prodUrl", PROD_URL);
  eleventyConfig.addGlobalData("layout", "base");
  eleventyConfig.addGlobalData("year", new Date().getFullYear());
  // eleventyConfig.addGlobalData("globalSettings", globalSettings);
  eleventyConfig.addGlobalData("languages", languages);
  eleventyConfig.addGlobalData("defaultLanguage", defaultLanguage);
  eleventyConfig.addGlobalData("defaultLangCode", defaultLangCode);
  eleventyConfig.addGlobalData("brandConfig", brandConfig);
  eleventyConfig.addGlobalData("inlineAllStyles", inlineAllStyles);
  eleventyConfig.addGlobalData("brandStyles", brandStyles);
  await fontPreloadTagsReady;
  eleventyConfig.addGlobalData("fontPreloadTags", fontPreloadTags);
  // eleventyConfig.addGlobalData("pageFooter", "");
  // Computed Data
  eleventyConfig.addGlobalData("eleventyComputed", eleventyComputed);
  eleventyConfig.addGlobalData("ldWebSite", ldWebSite);

  // --------------------- Collections
  eleventyConfig.addCollection("sitemap", function (collectionApi) {
    return collectionApi.getAll().map((item, index, all) => {
      const links =
        languages.length < 2
          ? undefined
          : all
              .filter((template) => {
                return (
                  (template.data.translationKey &&
                    template.data.translationKey ===
                      item.data.translationKey) ||
                  (template.data.localizationKey &&
                    template.data.localizationKey === item.data.localizationKey)
                );
              })
              .map((i) => {
                return {
                  url: i.page.url,
                  lang: i.data.lang,
                };
              });

      return {
        url: item.url,
        date: item.date,
        data: {
          ...item.data,
          sitemap: {
            ...item.data.sitemap,
            links,
          },
        },
      };
    });
  });

  // --------------------- Plugins Early
  // The per-output file tree is debug-level detail; it also bypasses the
  // logger (raw console.log) so it can only be gated by registration.
  if (log.isEnabled("debug")) eleventyConfig.addPlugin(directoryOutputPlugin);
  eleventyConfig.addPlugin(HtmlBasePlugin);
  eleventyConfig.addPlugin(RenderPlugin);
  eleventyConfig.addPlugin(IdAttributePlugin, {
    selector: "h1,h2,h3,h4,h5,h6,.id", // default: "h1,h2,h3,h4,h5,h6"
  });
  eleventyConfig.addPlugin(I18nPlugin, {
    defaultLanguage: defaultLangCode, // Required
    // Rename the default universal filter names
    filters: {
      // transform a URL with the current page’s locale code
      url: "locale_url_original",

      // find the other localized content for a specific input file
      links: "locale_links_original",
    },
  });
  // I18nPlugin derives `page.lang` from the URL's first segment, which is the
  // page *slug* on unprefixed default-language pages — a slug like
  // "la-vie-de-l-ecole" passes its ISO-639 check and becomes the "lang".
  // Re-derive it from filePathStem like the `lang` computed (must be
  // registered after the plugin to win the merge).
  eleventyConfig.addGlobalData("eleventyComputed.page.lang", () => {
    return (data) =>
      langCodeForPage(
        { filePathStem: data.page.filePathStem, lang: data.lang },
        data.languages || languages,
        defaultLangCode,
      );
  });
  eleventyConfig.addPlugin(eleventyNavigationPlugin);
  eleventyConfig.addPlugin(eleventyImageTransformPlugin, imageTransformOptions);
  eleventyConfig.addPlugin(yamlData);
  await eleventyConfig.addPlugin(cmsConfigPlugin, {
    CMS_IMPORT,
    CONTENT_DIR,
    iconLists,
  });
  eleventyConfig.addPlugin(autoCollections);
  eleventyConfig.addPlugin(faviconsPlugin, {
    inputDir: WORKING_DIR_ABSOLUTE,
    inputIconsSubdir: ICONS_DIR,
    outputDir: path.resolve(OUTPUT_DIR),
    outputIconsSubdir: "assets/icons",
    manifestData: { name: SITE_NAME },
  });
  // TODO: we want to remove webC entirely
  // eleventyConfig.addPlugin(pluginWebc, {
  //   components: [
  //     "npm:@11ty/eleventy-img/*.webc",
  //     "src/components/**/*.webc",
  //     `${WORKING_DIR}/_components/**/*.webc`,
  //   ],
  //   useTransform: true,
  //   bundlePluginOptions: {
  //     transforms: [
  //       async function (content) {
  //         let { type, page } = this;

  //         if (type === "css") {
  //           let { code, map } = lightningTransform({
  //             // filename: 'style.css',
  //             code: Buffer.from(content),
  //             minify: MINIFY,
  //             // sourceMap: true
  //           });

  //           return code;
  //         }
  //         return content;
  //       },
  //     ],
  //   },
  // });
  log.debug("build", "build.context", `${BUILD_LEVEL} · base ${BASE_URL}`);
  /** @type {import("eleventy-plugin-robotstxt/typedefs.js").EleventyPluginRobotsTxtOptions} */
  const eleventyPluginRobotsTxtOptions =
    BUILD_LEVEL === "production"
      ? {
          frontMatterOverrides: { layout: null },
          sitemapURL: `${BASE_URL}/sitemap.xml`,
          // Rely on on-page 'noindex' tags so we make sure crawling is allowed
          rules: new Map([
            ["*", [{ allow: "/" }, { disallow: "/admin/config.json" }]],
          ]),
        }
      : {
          frontMatterOverrides: { layout: null },
          sitemapURL: `${BASE_URL}/sitemap.xml`,
          // shouldBlockAIRobots: true,
          rules: new Map([["*", [{ disallow: "/" }]]]),
        };
  eleventyConfig.addPlugin(pluginRobotsTxt, eleventyPluginRobotsTxtOptions);
  // NOTE: We only want 'published' pages in the sitemap
  eleventyConfig.addPlugin(pluginSitemap, {
    sitemap: {
      hostname: BASE_URL,
    },
  });
  eleventyConfig.addPlugin(pluginIcons, {
    sources: iconSources,
    icon: {
      // Also records usage for the CMS preview's bundled icon map.
      class: (name, source) => {
        recordIconUse(source, name);
        return `icon icon-${source} icon-${name}`;
      },
      transform: async (svg) => {
        const min = (svg || "").replace(/\s+/g, " ");
        return min;
      },
    },
  });

  eleventyConfig.addPlugin(privateEmbed, {
    // Bare-URL rewriting stays off — embeds are authored via {% embed url="…" %}.
    // (import { attachUrlTransform } to register the transform manually.)
    transform: false,
    embedClass: "embed",
    providers: {
      youtube: { titleOptions: { download: true } },
      vimeo: { titleOptions: { download: true } },
    },
  });

  // eleventyConfig.addPlugin(pluginCodeblocks([pluginCodeBlocksCharts]));

  // Add classes to specific elements depending on the project
  const userHtmlClassesImport = await userHtmlClasses();
  await eleventyConfig.addPlugin(htmlClassesTransform, {
    classes: {
      // <selector>: "<class>",
      // html: "imported-html-class",
      // body: "imported-body-class",
      ...(userHtmlClassesImport || {}),
    },
  });

  // await eleventyConfig.addPlugin(ctxCss);
  // ctx-css: resolves `_data/brand/*.yaml` + `brand.yaml` + defaults into
  // `ctxData`, compiles the brand CSS (`ctxBrandCss` global data) and
  // registers the `{% ctxCss %}` delivery shortcode.
  await eleventyConfig.addPlugin(ctxCssPlugin);
  await eleventyConfig.addPlugin(buildExternalCSS);
  await eleventyConfig.addPlugin(pluginUnoCSS);
  await eleventyConfig.addPlugin(ioElementsTransform);

  // --------------------- Populate files and default content
  eleventyConfig.addPassthroughCopy({
    // Copy User's editorComponents.js to be used in the CMS
    ...(hasUserEditorComponents
      ? {
          [`${WORKING_DIR}/_config/editorComponents.js`]:
            "admin/userEditorComponents.js",
        }
      : {}),
    ...(hasUserFieldTypes
      ? {
          [`${WORKING_DIR}/_config/fieldTypes.js`]: "admin/userFieldTypes.js",
        }
      : {}),
    // Populate Default Content: Copy `src/content-static/` to `dist`
    [enginePath("src/content-static")]: "/",
    // Copy User's files: `src/content-static/` to `dist`
    [`${WORKING_DIR}/_files`]: "/assets/files/",
    [`${WORKING_DIR}/_files/_redirects`]: "_redirects",
    [`${WORKING_DIR}/_files/_headers`]: "_headers",
    // All CSS files to assets
    [`${WORKING_DIR}/*.css`]: "/assets/styles/",
    [enginePath("assets/js/instant-page.js")]: "assets/js/instant-page.js",
    // TODO:
    // "node_modules/formbouncerjs/dist/bouncer.polyfills.min.js": "assets/js/formbouncer.js",
    // Add like this:
    // <script type="module">
    //   import "/assets/js/formbouncer.js";
  });

  // Populate Default Content with virtual templates
  await eleventyConfig.addPlugin(populateInputDir, {
    // logLevel: 'debug',
    sources: [
      // TODO: Make this selectable from the CMS
      enginePath(`src/themes/${POKO_THEME}`),
      enginePath("src/content"),
    ],
  });
  // Partials expand on the renderFile shortcode
  await eleventyConfig.addPlugin(partialsPlugin, {
    defaultExt: ["11ty.js", "njk", "md"],
    dirs: [
      {
        pattern: path.join(WORKING_DIR, "*", PARTIALS_DIR),
        resolveDiscriminant: (data) => (data?.lang ? `/${data.lang}/` : ""),
      },
      path.join(WORKING_DIR, PARTIALS_DIR),
      enginePath(`src/themes/${POKO_THEME}/_partials`),
      enginePath("src/content/_partials"),
    ],
    shortcodeAliases: [
      "partial",
      "htmlPartial",
      "component",
      // "section"
    ],
    pairedShortcodeAliases: [
      "partialWrapper",
      "htmlPartialWrapper",
      "componentWrapper",
    ],
  });

  // Copy files (Keystatic)
  // Retrieve public files from the _files directory
  // eleventyConfig.addPlugin(keystaticPassthroughFiles)

  // --------------------- Layouts
  eleventyConfig.addLayoutAlias("base", "base.html");

  // --------------------- Filters
  // Slug
  eleventyConfig.addFilter("slugifyPath", (input) =>
    slugifyPath(input, eleventyConfig),
  );
  // Files
  eleventyConfig.addAsyncFilter("glob", globFilter);
  // I18n
  eleventyConfig.addFilter("locale_url", locale_url);
  eleventyConfig.addFilter("link", locale_url); // Alias for locale_url
  eleventyConfig.addFilter("locale_links", locale_links);
  eleventyConfig.addFilter("tagLabel", tagLabel);
  // Date
  eleventyConfig.addFilter("toIsoString", toISOString);
  eleventyConfig.addFilter("formatDate", formatDate);
  eleventyConfig.addFilter("dateToSlug", dateToSlug);
  eleventyConfig.addFilter("toLocaleString", toLocaleString);
  eleventyConfig.addFilter("formatDateLocalized", formatDateLocalized);
  // Array
  eleventyConfig.addFilter("filterCollection", filterCollection);
  eleventyConfig.addFilter("join", join);
  eleventyConfig.addFilter("first", first);
  eleventyConfig.addFilter("last", last);
  eleventyConfig.addFilter("randomFilter", randomFilter);
  eleventyConfig.addFilter("sortCollection", sortCollection);
  eleventyConfig.addFilter("asc", asc);
  eleventyConfig.addFilter("desc", desc);
  // Images
  eleventyConfig.addAsyncFilter("ogImage", ogImageSrc);
  eleventyConfig.addAsyncFilter("image", imageFilter);
  eleventyConfig.addAsyncFilter("imgStats", imgStats);
  // Email
  eleventyConfig.addFilter("emailLink", emailLink);
  eleventyConfig.addFilter("email", email);
  // HTML helpers
  eleventyConfig.addFilter("htmlAttrs", htmlAttrs);
  eleventyConfig.addFilter("htmlImgAttrs", htmlImgAttrs);
  eleventyConfig.addFilter("ioAttr", ioAttr);
  eleventyConfig.addFilter("io", ioAttr);

  // --------------------- Shortcodes
  // eleventyConfig.addAsyncShortcode("partial", partialShortcode);
  // eleventyConfig.addShortcode("section", function (...rest) {
  //   console.log(rest);
  //   return "SECTIONS";
  // });
  // await eleventyConfig.addAsyncShortcode("links", links);
  eleventyConfig.addShortcode("n", newLine);
  eleventyConfig.addShortcode("br", htmlLineBreak);
  await eleventyConfig.addNunjucksAsyncShortcode(
    "fetchFile",
    fetchFileShortcode,
  );
  eleventyConfig.addPairedShortcode("link", linkPairedShortcode);
  eleventyConfig.addPairedShortcode("button", buttonPairedShortcode);
  // TODO: remove these someday!
  // We are keeping for now for easier migration from '{% link' to '{% linkSimple' before manually replacing
  eleventyConfig.addAsyncShortcode("linkSimple", linkShortcode);
  eleventyConfig.addShortcode("buttonSimple", buttonShortcode);
  // LQIP: gives the image shortcode access to the `html` bundle manager so it
  // can push eager-image <link rel=preload> tags into the page's `head` bucket.
  wireLqipBundleManager(eleventyConfig);
  eleventyConfig.addShortcode("image", image);
  eleventyConfig.addPairedShortcode("gallery", gallery);
  // eleventyConfig.addPairedShortcode("wrapper", wrapper);
  // {% embed %} is registered by the private-embed plugin.
  // Note: `sections` shortcode is registered by the partialShortcodes plugin.
  // eleventyConfig.addPairedShortcode("calloutShortcode", calloutShortcode);
  // eleventyConfig.addShortcode("ogImageSelected", ogImageSelected);
  // eleventyConfig.addShortcode(
  //   "emailLink",
  //   function emailLink(email, subject, body, cc, bcc) {
  //     // Use it like so: {{ "hello@mookai.be" | emailLink("Subject", "Body", "CC", "BCC") }}
  //     const { element } = obfuscateEmail(email, subject, body, cc, bcc);
  //     // return element;
  //     //   return this.env.filters.safe(element);
  //     console.log(this);
  //     return element;
  //   }
  // );

  // --------------------- Bundles (late to override WebC Plugin)
  // eleventyConfig.addPlugin(function (eleventyConfig) {
  //   eleventyConfig.addBundle("css", {
  //     // File extension used for bundle file output, defaults to bundle name
  //     outputFileExtension: "css",
  //     // Name of shortcode for use in templates, defaults to bundle name
  //     shortcodeName: "css",
  //     // shortcodeName: false, // disable this feature.
  //     // Any <style> tags in the HTML should be included in this bundle -> https://www.11ty.dev/docs/plugins/bundle/#bundling-html-node-content
  //     bundleHtmlContentFromSelector: "style",
  //   });
  // });

  // Deferred Config
  await eleventyConfig.addPlugin(customRenderersPlugin);
  await eleventyConfig.addPlugin(partialShortcodesPlugin);

  await eleventyConfig.addPlugin(async function (eleventyConf) {
    eleventyConf.versionCheck(">=3.0.0-alpha.1");
    // const { dir } = eleventyConf;

    // const safeFilter = this.env.filters.safe;
    const partialShortcodeFn = eleventyConfig.universal.shortcodes.partial;

    await eleventyConf.addShortcode("section", async function (...args) {
      // Old Section implementation mirroring Partial
      if (args.length > 1) {
        const partialFileName = args[0];
        const data = args[1] || {};
        log.warnOnce(
          `dep:section:${partialFileName}`,
          "partials",
          "shortcode.deprecated",
          `DEPRECATED: Section (calling "${partialFileName}") is using the old syntax.`,
        );

        return await partialShortcodeFn
          .call(this, partialFileName, data)
          .catch((e) => {
            log.error("partials", "shortcode.error", e?.message ?? String(e), {
              error: e,
            });
            return "";
          });
      }
      if (args.length !== 1 || typeof args[0] !== "object") {
        log.error(
          "partials",
          "shortcode.error",
          `Section shortcode called with invalid arguments: ${args}`,
        );
        return "";
      }

      // {% section type="grid", vars={}, blocks=[], advanced={ sectionSlug="", vars={}} %}
      const { type, vars, blocks, advanced } = args?.[0] || {};
      const { sectionSlug, vars: advancedVars } = advanced || {};
      let partialFileName =
        (sectionSlug ? sectionSlug : `_sections/${type || "catch-error"}`) +
        ".njk";

      return await partialShortcodeFn
        .call(this, partialFileName, { blocks, ...vars, ...advancedVars })
        .catch((e) => {
          log.error("partials", "shortcode.error", e?.message ?? String(e), {
            error: e,
          });
          return "<< SECTION ERROR >>";
        });
    });
  });
}
