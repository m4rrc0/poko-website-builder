import {
  sectionPartialNames,
  otherPartialNames,
  makePartialHandlers,
  withSectionsAppended,
} from "./handlers.js";

export default async function (eleventyConfig, pluginOptions) {
  eleventyConfig.versionCheck(">=3.0.0-alpha.1");

  const partialShortcodeFn = eleventyConfig.universal.shortcodes.partial;
  const renderContentFilterFn = eleventyConfig.universal.filters.renderContent;

  // Handler bodies are shared with the CMS preview (handlers.js) — the build
  // just injects Eleventy's real partial/renderContent implementations.
  const { named, collection, details, toggle, accordion, sections } =
    makePartialHandlers({
      renderPartial: partialShortcodeFn,
      renderContent: renderContentFilterFn,
    });

  for (const partialName of [...sectionPartialNames, ...otherPartialNames]) {
    await eleventyConfig.addPairedAsyncShortcode(
      partialName,
      named(partialName),
    );
  }
  await eleventyConfig.addPairedAsyncShortcode("collection", collection);
  await eleventyConfig.addPairedAsyncShortcode("details", details);
  await eleventyConfig.addPairedAsyncShortcode("toggle", toggle);
  await eleventyConfig.addPairedAsyncShortcode("accordion", accordion);
  await eleventyConfig.addPairedAsyncShortcode("sections", sections);

  // Frontmatter `sections` with no `{% sections %}` placement in the body get
  // the tag appended to the raw input — sections render after the body
  // content. Skipped for .11ty.js (see handlers.js for the shared rule).
  eleventyConfig.addPreprocessor(
    "Sections auto-append",
    "md,njk,html",
    (data, content) => withSectionsAppended(content, data?.sections),
  );
}
