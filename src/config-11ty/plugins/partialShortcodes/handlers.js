import { log } from "../../../utils/log/logger.js";

// Shared between the build plugin (index.js) and the CMS preview nunjucks
// env (cms-config/preview/preview-njk.js): the paired-shortcode names and
// the handlers that dispatch them to `_*` partials. Both sides register the
// same tags — define them once here so the preview cannot drift from the
// real pipeline.
//
// `deps.renderPartial`/`deps.renderContent` are always invoked
// `.call(this, …)` so the shortcode context (`this.ctx`, `this._helpers`…)
// flows through — pass plain functions, never arrows bound to the wrong
// `this`. The build passes Eleventy's universal `partial` shortcode and
// `renderContent` filter; the preview passes its own equivalents.

export const sectionPartialNames = [
  "sectionRaw",
  "sectionHeader",
  "sectionFooter",
  "sectionFlow",
  "sectionGrid",
  "sectionTwoColumns",
  "sectionCollection",
  "sectionReel",
  "sectionBuilder",
];

export const otherPartialNames = [
  "wrapper",
  "gallery",
  "flow",
  "flowItem",
  "grid",
  "gridItem",
  "twoColumns",
  "twoColumnsItem",
  "collectionWrapper",
  "collectionItem",
  "reel",
  "reelItem",
  "area",
  "areaRaw",
];

// `{% sections %}` auto-placement: when a page body never places the tag,
// append it to the raw input so frontmatter `sections` still render after the
// body content. Shared between the build preprocessor (index.js) and the CMS
// preview (preview-runtime.js) so both agree on what counts as "placed" — a
// plain source scan: tag-like text inside `{# #}` comments/`{% raw %}`/code
// fences or inside included partials counts as placed (documented
// limitation). `.11ty.js` pages are out of scope — njk tags can't be appended
// to JS source.
export const SECTIONS_TAG = /{%\s*sections\b/;

export const withSectionsAppended = (content, sections) => {
  const src = typeof content === "string" ? content : "";
  if (!Array.isArray(sections) || sections.length === 0) return src;
  if (SECTIONS_TAG.test(src)) return src;
  return `${src.trimEnd()}\n\n{% sections %}{% endsections %}\n`;
};

export const makePartialHandlers = ({
  renderPartial,
  renderContent,
  keyPathFor,
}) => {
  // Paired shortcode body → render inner content, then wrap it in the named
  // `_*` partial (`{% sectionGrid %}…{% endsectionGrid %}` → `_sectionGrid`).
  const renderNamedPartial = async function (
    partialName,
    content,
    dataManual,
    templateEngineOverride,
    partialDefaults,
  ) {
    const contentTrimmed = typeof content === "string" ? content.trim() : "";
    const contentRendered = contentTrimmed
      ? await renderContent.call(this, contentTrimmed, "njk,md", {
          ...this.ctx,
          ...dataManual,
        })
      : "";
    return renderPartial.call(
      this,
      partialName,
      { ...partialDefaults, content: contentRendered, ...dataManual },
      templateEngineOverride,
    );
  };

  // Paired shortcodes whose first arg may be a bare positional string —
  // `{% details "Summary" %}`, `{% accordion "faq" %}` — mapping it to the
  // partial's primary prop while the kwargs form (`summary="…"`,
  // `name="…"`) works unchanged. `{% details "T", open=true %}` lands the
  // kwargs object one slot later; fold it back instead of mistaking it for
  // a template-engine override.
  const positionalNamed = (partialName, prop) =>
    async function (content, dataManual, templateEngineOverride) {
      const data =
        typeof dataManual === "string"
          ? { [prop]: dataManual }
          : { ...(dataManual ?? {}) };
      let engine = templateEngineOverride;
      if (engine && typeof engine === "object") {
        const { __keywords, ...kwargs } = engine;
        Object.assign(data, kwargs);
        engine = undefined;
      }
      return renderNamedPartial.call(
        this,
        `_${partialName}`,
        content,
        data,
        engine,
        // Mask page metadata on the disclosure, not in its Markdown body.
        prop === "summary" ? { summary: "" } : undefined,
      );
    };

  return {
    renderNamedPartial,

    // {% wrapper %}…{% endwrapper %} → `_wrapper` partial, etc.
    named: (partialName) =>
      async function (content, dataManual, templateEngineOverride) {
        return renderNamedPartial.call(
          this,
          `_${partialName}`,
          content,
          dataManual,
          templateEngineOverride,
        );
      },

    // `collection` is registered separately so its inner content is passed
    // RAW (not pre-rendered in the parent context). The `_collection` partial
    // renders it once per item with `item` in scope, enabling per-item
    // templating like:
    //   {% collection collection="pages" %}<li>{{ item.title }}</li>{% endcollection %}
    collection: async function (content, dataManual, templateEngineOverride) {
      return renderPartial.call(
        this,
        "_collection",
        {
          content: typeof content === "string" ? content : "",
          ...dataManual,
        },
        templateEngineOverride,
      );
    },

    // `details`/`accordion` are registered separately (not via
    // `otherPartialNames`) for the bare-positional sugar above.
    details: positionalNamed("details", "summary"),
    toggle: positionalNamed("toggle", "summary"),
    accordion: positionalNamed("accordion", "accordionName"),

    // Frontmatter-driven sections: dispatches each item in `ctx.sections` to
    // its matching `_${type}` partial, with the same content-rendering
    // semantics as the inline paired shortcodes above. Registered as a
    // *paired* shortcode (inner content is ignored) because Nunjucks fails to
    // parse zero-arg non-paired shortcode tags like `{% sections %}`
    // (`SyntaxError: Unexpected token ','` in generated code).
    sections: async function (_ignoredContent) {
      const items = this.ctx?.sections;
      if (!Array.isArray(items) || items.length === 0) return "";
      const rendered = await Promise.all(
        items.map(async (section, index) => {
          if (!section || typeof section !== "object") return "";
          const { type, content, ...dataManual } = section;
          if (!type) {
            log.warnOnce(
              `sections:no-type:${index}`,
              "partials",
              "section.no_type",
              `sections[${index}] is missing a "type"; skipping.`,
            );
            return "";
          }
          if (keyPathFor) dataManual["data-key-path"] = keyPathFor(index);
          return renderNamedPartial.call(
            this,
            `_${type}`,
            content ?? "",
            dataManual,
          );
        }),
      );
      return rendered.join("\n");
    },
  };
};
