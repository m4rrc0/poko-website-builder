import {
  env,
  activeCollections,
  editorComponents,
  // activeCollectionNames,
  iconLists,
  utilityClassGroups,
  utilitiesField,
} from "./env.js";
// import {
//   asyncPreview,
//   getRenderer,
//   sectionsSlots,
//   previewState,
//   setHtml,
//   SECTIONS_EMPTY_NOTE,
// } from "./preview-runtime.js";

const { CONTENT_DIR } = env;
// const iconLists = env?.iconLists || {};
const iconLibs = Object.keys(iconLists) || [];

const ec = (idExcl) => editorComponents.filter((id) => id !== idExcl);
const multilineToInline = (multi) => {
  return multi?.replace(/\n/g, "\\n")?.replace(/"/g, '\\"');
};
const inlineToMultiline = (inline) => {
  return inline?.replace(/\\n/g, "\n")?.replace(/\\"/g, '"');
};

// Apparently, in Sveltia, an object with an md field can hold keys like 'content:c111:text'
const njkAttrsStringFromObj = (obj) =>
  Object.entries(obj)
    .filter(
      ([key, value]) =>
        !!value && key !== "content" && !key.startsWith("content:"),
    )
    .map(([key, value]) => {
      if (typeof value === "string") {
        return `${key}="${value}"`;
      }
      return `${key}=` + JSON.stringify(value);
    })
    .join(", ");

const njkAttrsStringFromSectionAreaData = (areaData) => {
  // `type` is a CMS-side discriminator for the sectionBuilder areas list
  // (e.g. "areaRaw", "area"). It must NOT be serialized onto the tag.
  // `tagName` is an internal helper produced when parsing existing markup
  // and must also not be serialized. `utilities` is the unified styles
  // object — its class tokens merge into `class`, its `tag`/`attributes`
  // emit as a kwarg / raw attr string. Top-level `class`/`tag`/`attributes`
  // are still read for legacy data.
  const {
    content,
    attributes: legacyAttributes,
    type: _type,
    tagName: _tagName,
    utilities,
    tag: legacyTag,
    class: legacyClass,
    ...isolatedAttrs
  } = areaData || {};
  const mergedClass = [legacyClass, classListFromUtilities(utilities)]
    .filter(Boolean)
    .join(" ");
  const tag = legacyTag ?? utilities?.tag;
  const constructedAttrs = njkAttrsStringFromObj({
    ...(tag ? { tag } : {}),
    ...isolatedAttrs,
    ...(mergedClass ? { class: mergedClass } : {}),
  });
  const attrs = [constructedAttrs, legacyAttributes, utilities?.attributes]
    .filter(Boolean)
    .join(", ");

  return attrs;
};

function toQuotableString(text) {
  return text
    ? text
        .replace(/\\/g, "\\\\") // escape backslashes first
        .replace(/"/g, '\\"') // escape double quotes
        .replace(/\n/g, "\\n") // escape newlines
        .replace(/\r/g, "\\r") // escape carriage returns
        .replace(/\t/g, "\\t") // escape tabs
    : undefined;
}

function fromQuotableString(text) {
  return text
    .replace(/\\t/g, "\t") // unescape tabs
    .replace(/\\r/g, "\r") // unescape carriage returns
    .replace(/\\n/g, "\n") // unescape newlines
    .replace(/\\"/g, '"') // unescape double quotes
    .replace(/\\\\/g, "\\"); // unescape backslashes last
}

// Helper function to extract property values with balanced brackets/braces
const extractProperty = (argumentsString = "", propName) => {
  const startIndex = argumentsString.indexOf(propName + "=");
  if (startIndex === -1) return null;

  const valueStart = startIndex + propName.length + 1;
  const firstChar = argumentsString[valueStart];

  // Determine opening and closing delimiters
  let openChar, closeChar;
  if (firstChar === "[") {
    openChar = "[";
    closeChar = "]";
  } else if (firstChar === "{") {
    openChar = "{";
    closeChar = "}";
  } else {
    return null;
  }

  let depth = 0;
  let inString = false;
  let escape = false;

  for (let i = valueStart; i < argumentsString.length; i++) {
    const char = argumentsString[i];

    if (escape) {
      escape = false;
      continue;
    }
    if (char === "\\") {
      escape = true;
      continue;
    }
    if (char === '"') {
      inString = !inString;
      continue;
    }
    if (!inString) {
      if (char === openChar) depth++;
      if (char === closeChar) {
        depth--;
        if (depth === 0) {
          return argumentsString.substring(valueStart, i + 1);
        }
      }
    }
  }
  return null;
};

const extractJsonProperty = (str, propName) => {
  const value = extractProperty(str, propName);
  return value ? JSON.parse(value) : null;
};

// Helper function to extract quoted string values
const extractQuotedString = (argumentsString, propName) => {
  const startIndex = argumentsString.indexOf(propName + "=");
  if (startIndex === -1) return null;

  const valueStart = startIndex + propName.length + 1;
  const firstChar = argumentsString[valueStart];

  // Must start with a quote
  if (firstChar !== '"') return null;

  let escape = false;

  // Start from the character after the opening quote
  for (let i = valueStart + 1; i < argumentsString.length; i++) {
    const char = argumentsString[i];

    if (escape) {
      escape = false;
      continue;
    }
    if (char === "\\") {
      escape = true;
      continue;
    }
    if (char === '"') {
      // Found closing quote - return the content without quotes
      return argumentsString.substring(valueStart + 1, i);
    }
  }
  return null;
};

// Helper function to extract simple values (quoted strings, numbers, booleans, unquoted strings)
// Does NOT match complex values like objects {} or arrays []
const extractSimpleValue = (argumentsString, propName) => {
  const startIndex = argumentsString.indexOf(propName + "=");
  if (startIndex === -1) return null;

  const valueStart = startIndex + propName.length + 1;
  const firstChar = argumentsString[valueStart];

  // Skip if it's a complex value (object or array)
  if (firstChar === "{" || firstChar === "[") return null;

  // Handle quoted strings (double quotes)
  if (firstChar === '"') {
    let escape = false;
    for (let i = valueStart + 1; i < argumentsString.length; i++) {
      const char = argumentsString[i];
      if (escape) {
        escape = false;
        continue;
      }
      if (char === "\\") {
        escape = true;
        continue;
      }
      if (char === '"') {
        return argumentsString.substring(valueStart + 1, i);
      }
    }
    return null;
  }

  // Handle quoted strings (single quotes)
  if (firstChar === "'") {
    let escape = false;
    for (let i = valueStart + 1; i < argumentsString.length; i++) {
      const char = argumentsString[i];
      if (escape) {
        escape = false;
        continue;
      }
      if (char === "\\") {
        escape = true;
        continue;
      }
      if (char === "'") {
        return argumentsString.substring(valueStart + 1, i);
      }
    }
    return null;
  }

  // Handle unquoted values (numbers, booleans, simple strings)
  // Extract until we hit a delimiter (comma, space, or end of string)
  let valueEnd = valueStart;
  while (
    valueEnd < argumentsString.length &&
    argumentsString[valueEnd] !== "," &&
    argumentsString[valueEnd] !== " " &&
    argumentsString[valueEnd] !== "\n" &&
    argumentsString[valueEnd] !== "\r" &&
    argumentsString[valueEnd] !== "\t"
  ) {
    valueEnd++;
  }

  const rawValue = argumentsString.substring(valueStart, valueEnd).trim();
  if (!rawValue) return null;

  return rawValue;
};

// ⚠️ Use this one !!!
/**
 * Extracts specified attributes from a string (quoted or unquoted)
 * Works with both Nunjucks (comma-separated) and HTML (space-separated) attributes
 * @param {string} attributesString - The string containing attributes
 * @param {string[]} propNames - Array of attribute names to extract
 * @returns {{ extracted: Object<string, string|boolean|number|null>, remaining: string }}
 */
const extractAttributes = (attributesString, propNames) => {
  const extracted = {};
  let remaining = attributesString;

  for (const propName of propNames) {
    // Fast-path: bracket/brace values (e.g. filters=[...]) cannot be matched by
    // the regex below. Delegate to extractProperty which does balanced parsing.
    const jsonValue = extractProperty(remaining, propName);
    if (jsonValue !== null) {
      extracted[propName] = JSON.parse(jsonValue);
      const token = propName + "=" + jsonValue;
      const idx = remaining.indexOf(token);
      const before = remaining.slice(0, idx);
      const after = remaining.slice(idx + token.length);
      remaining = (before + after)
        .replace(/^[,\s]+|[,\s]+$/g, "")
        .replace(/\s*,\s*,\s*/g, ", ")
        .trim();
      continue;
    }

    // Pattern handles:
    // - Double quoted: attr="value" (with escape support)
    // - Single quoted: attr='value' (with escape support)
    // - Unquoted: attr=value (ends at comma, space, or end)
    const pattern = new RegExp(
      `(^|[,\\s])\\s*(${propName}\\s*=\\s*(?:` +
        `"(?:[^"\\\\]|\\\\.)*"|` + // double quoted
        `'(?:[^'\\\\]|\\\\.)*'|` + // single quoted
        `[^,\\s"']+` + // unquoted (no spaces, commas, or quotes)
        `))\\s*([,\\s]|$)`,
    );

    const match = remaining?.match(pattern);
    if (match) {
      // Extract value - handle all three formats
      const attrPart = match[2];
      const eqIndex = attrPart.indexOf("=");
      let value = attrPart.slice(eqIndex + 1).trim();

      // Remove surrounding quotes and unescape if quoted
      const isQuoted =
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"));

      if (isQuoted) {
        const quote = value[0];
        value = value
          .slice(1, -1)
          .replace(new RegExp(`\\\\${quote}`, "g"), quote);
      } else {
        // Coerce unquoted values to native types
        if (value === "true") value = true;
        else if (value === "false") value = false;
        else if (value === "null") value = null;
        else if (value === "undefined") value = undefined;
        else if (!isNaN(value) && value !== "") value = Number(value);
      }
      extracted[propName] = value;

      // Remove the attribute, preserving one separator if between other attrs
      const leadingSep = match[1];
      const trailingSep = match[3];
      let replacement = "";
      if (
        leadingSep &&
        trailingSep &&
        !/^$/.test(leadingSep) &&
        !/^$/.test(trailingSep)
      ) {
        replacement = leadingSep === "," || trailingSep === "," ? ", " : " ";
      }
      remaining = remaining.replace(match[0], replacement);
    } else {
      // Ignoring absent attributes should be fine
      // extracted[propName] = null;
    }
  }

  // Clean up separators and whitespace
  remaining = remaining
    ?.replace(/^[,\s]+|[,\s]+$/g, "")
    .replace(/\s*,\s*,\s*/g, ", ")
    .trim();

  return { extracted, remaining };
};

/**
 * Extracts attributes and content from a paired Nunjucks tag
 * @param {string} contentString - The string to search in
 * @param {string} tagName - The tag name (e.g., 'sectionHeader', 'gridItem')
 * @returns {{ attributes: string|null, content: string } | null}
 */
const extractWithNunjucksTag = (contentString, tagName) => {
  if (!contentString) return null;

  // Matches: {% tagName [attributes] %} content {% endtagName %}
  const regex = new RegExp(
    `{%\\s*${tagName}(?:\\s+([^%]*?))?\\s*%}\\s*([\\s\\S]*?)\\s*{%\\s*end${tagName}\\s*%}`,
    "ms",
  );

  const match = contentString.match(regex);
  if (!match) return null;

  return {
    attributes: match[1]?.trim() || null, // null if no attributes
    content: match[2].trim(),
  };
};

// Variant for extracting ALL occurrences
const extractAllWithNunjucksTag = (contentString, tagName) => {
  if (!contentString) return [];

  const regex = new RegExp(
    `{%\\s*${tagName}(?:\\s+([^%]*?))?\\s*%}\\s*([\\s\\S]*?)\\s*{%\\s*end${tagName}\\s*%}`,
    "gms",
  );

  const results = [];
  let match;
  while ((match = regex.exec(contentString)) !== null) {
    results.push({
      attributes: match[1]?.trim() || null,
      content: match[2].trim(),
    });
  }
  return results;
};

const extractSectionAreaData = (contentString, tagName) => {
  const { attributes, content } =
    extractWithNunjucksTag(contentString || "", tagName) || {};
  const utilities = stylesFromAttrString(attributes);
  return {
    ...(utilities ? { utilities } : {}),
    content,
  };
};

const extractAllSectionAreaData = (contentString, tagName) => {
  let items = extractAllWithNunjucksTag(contentString || "", tagName);
  items = items.map(({ attributes, content }) => {
    const utilities = stylesFromAttrString(attributes);
    return {
      ...(utilities ? { utilities } : {}),
      content,
    };
  });

  return items;
};

const extractAllSectionAreaDataMultipleTags = (contentString, tagNames) => {
  if (!contentString || !tagNames?.length) return [];

  const allMatches = [];

  tagNames.forEach((tagName) => {
    const regex = new RegExp(
      `{%\\s*${tagName}(?:\\s+([^%]*?))?\\s*%}\\s*([\\s\\S]*?)\\s*{%\\s*end${tagName}\\s*%}`,
      "gms",
    );

    let match;
    while ((match = regex.exec(contentString)) !== null) {
      allMatches.push({
        tagName,
        index: match.index,
        attributes: match[1]?.trim() || null,
        content: match[2].trim(),
      });
    }
  });

  // Sort by position to maintain order
  allMatches.sort((a, b) => a.index - b.index);

  // Process attributes for each match.
  // NOTE: only `class`/`tag` are promoted into the `utilities` styles object
  // here. `type` MUST be left in the remaining attributes string so that
  // `parseLayoutAttrs` (called later by parseTwoColumnsBody/parseGridBody/
  // parseFlowBody/parseReelBody/parseCollectionBody) can capture it as the
  // `layoutOptions.type` discriminator (e.g. "switcher", "fixedFluid",
  // "grid-fluid", ...).
  const items = allMatches.map(({ tagName, attributes, content }) => {
    const { extracted, remaining } = extractAttributes(attributes || "", [
      "class",
      "tag",
    ]);
    const { class: freeClass, utilities } = splitClassTokens(extracted?.class);
    const styles = {
      ...(utilities || {}),
      ...(freeClass ? { class: freeClass } : {}),
      ...(extracted?.tag ? { tag: extracted.tag } : {}),
    };
    return {
      tagName,
      ...(Object.keys(styles).length ? { utilities: styles } : {}),
      attributes: remaining,
      content,
    };
  });

  return items;
};

// ---------------------------------------------------------------------------
// Section helpers
// Shared building blocks for section fromBlock/toBlock implementations.
// ---------------------------------------------------------------------------

/**
 * Parse sectionHeader and sectionFooter from a section's inner content.
 * Returns `undefined` for empty header/footer so callers can spread directly.
 */
const parseSectionHeaderFooter = (sectionInner) => {
  const header = extractSectionAreaData(sectionInner, "sectionHeader");
  const footer = extractSectionAreaData(sectionInner, "sectionFooter");
  return {
    header: header?.content ? header : undefined,
    footer: footer?.content ? footer : undefined,
  };
};

/**
 * Build the `{% sectionHeader %}` and `{% sectionFooter %}` markup strings.
 * Returns empty strings for missing header/footer.
 */
const buildSectionHeaderFooterMarkup = ({ header, footer }) => {
  const headerAttrs = njkAttrsStringFromSectionAreaData(header);
  const headerContent = header?.content
    ? `{% sectionHeader ${headerAttrs} %}
${header.content}
{% endsectionHeader %}`
    : "";

  const footerAttrs = njkAttrsStringFromSectionAreaData(footer);
  const footerContent = footer?.content
    ? `{% sectionFooter ${footerAttrs} %}
${footer.content}
{% endsectionFooter %}`
    : "";

  return { headerContent, footerContent };
};

/**
 * Parse a layout tag's attribute string into { class, layoutOptions, attributes }.
 * `class` is promoted to top-level; `layoutOptions` holds the remaining known
 * layout keys; `attributes` holds any leftover raw attribute string.
 */
const parseLayoutAttrs = (attrsString, layoutKeys) => {
  const { extracted, remaining } = extractAttributes(attrsString || "", [
    "class",
    "tag",
    ...layoutKeys,
  ]);
  const { class: className, tag, ...layoutOptions } = extracted;
  const { class: freeClass, utilities } = splitClassTokens(className);
  const styles = {
    ...(utilities || {}),
    ...(freeClass ? { class: freeClass } : {}),
    ...(tag ? { tag } : {}),
    ...(remaining ? { attributes: remaining } : {}),
  };
  return {
    ...(Object.keys(styles).length ? { utilities: styles } : {}),
    layoutOptions,
  };
};

/**
 * Build a layout tag's attribute string from { class, utilities, layoutOptions,
 * attributes }. Produces `tag="x", layoutKey="v", class="...", <raw attrs>`.
 * Top-level `class`/`attributes` are still read for legacy data — the
 * `utilities` styles object is canonical (`utilities.class` merges into the
 * class list; `utilities.tag`/`utilities.attributes` emit kwarg/raw attrs).
 */
const buildLayoutAttrsString = ({
  class: className,
  utilities,
  layoutOptions,
  attributes,
}) =>
  [
    njkAttrsStringFromObj({
      ...(utilities?.tag ? { tag: utilities.tag } : {}),
      ...(layoutOptions || {}),
      class:
        [className, classListFromUtilities(utilities)]
          .filter(Boolean)
          .join(" ") || undefined,
    }),
    [utilities?.attributes, attributes].filter(Boolean).join(", "),
  ]
    .filter(Boolean)
    .join(", ");

// Known layout attribute keys per layout element
const FLOW_LAYOUT_KEYS = ["type", "gap"];
const TWO_COLUMNS_LAYOUT_KEYS = [
  "type",
  "gap",
  "widthWrap",
  "widthFixed",
  "widthFluidMin",
  "fixedSide",
];
const GRID_LAYOUT_KEYS = ["type", "gap", "widthWrap", "columns"];
const REEL_LAYOUT_KEYS = ["type", "itemWidth", "height", "gap", "noBar"];
// Union of all layout keys supported by the collection component
const COLLECTION_LAYOUT_KEYS = [
  "type",
  "gap",
  "widthWrap",
  "columns",
  "itemWidth",
  "height",
  "noBar",
];
// Union of all layout keys supported by the gallery component (flow +
// twoColumns + grid + reel families).
const GALLERY_LAYOUT_KEYS = [
  "type",
  "gap",
  "widthWrap",
  "columns",
  "widthColumnMin",
  "widthColumnMax",
  "fixedSide",
  "widthFixed",
  "widthFluidMin",
  "itemWidth",
  "height",
  "noBar",
];
// Per-image `{% image %}` kwargs emitted/shared via the gallery's
// `imageOptions` field (subset of the image component's args). `wrapper`
// wraps that image itself, so `_gallery`'s item wrap leaves it alone.
const GALLERY_IMAGE_KEYS = [
  "aspectRatio",
  "width",
  "loading",
  "objectFit",
  "wrapper",
];

/**
 * Parse a `{% twoColumns %}...{% endtwoColumns %}` block into structured data.
 * `block` is the result of `extractWithNunjucksTag` (or equivalent), i.e.
 * `{ attributes, content }`. Returns `undefined` if block is missing.
 */
const parseTwoColumnsBody = (block) => {
  if (!block) return undefined;
  const { utilities, layoutOptions } = parseLayoutAttrs(
    block.attributes,
    TWO_COLUMNS_LAYOUT_KEYS,
  );

  const items = extractAllSectionAreaData(
    block.content || "",
    "twoColumnsItem",
  );

  return {
    utilities,
    layoutOptions,
    itemLeft: items[0]?.content ? items[0] : undefined,
    itemRight: items[1]?.content ? items[1] : undefined,
  };
};

/**
 * Build a `{% twoColumns %}...{% endtwoColumns %}` markup string from structured data.
 * Returns an empty string if neither itemLeft nor itemRight has content.
 */
const buildTwoColumnsBody = ({
  class: className,
  utilities,
  layoutOptions,
  attributes,
  itemLeft,
  itemRight,
}) => {
  const leftAttrs = njkAttrsStringFromSectionAreaData(itemLeft);
  const leftContent = itemLeft?.content
    ? `{% twoColumnsItem ${leftAttrs} %}
${itemLeft.content}
{% endtwoColumnsItem %}`
    : "";

  const rightAttrs = njkAttrsStringFromSectionAreaData(itemRight);
  const rightContent = itemRight?.content
    ? `{% twoColumnsItem ${rightAttrs} %}
${itemRight.content}
{% endtwoColumnsItem %}`
    : "";

  if (!leftContent && !rightContent) return "";

  const attrsStr = buildLayoutAttrsString({
    class: className,
    utilities,
    layoutOptions,
    attributes,
  });

  return `{% twoColumns ${attrsStr} %}
${leftContent}
${rightContent}
{% endtwoColumns %}`;
};

/**
 * Parse a `{% grid %}...{% endgrid %}` block into structured data.
 * `block` is `{ attributes, content }`. Returns `undefined` if block is missing.
 */
const parseGridBody = (block) => {
  if (!block) return undefined;
  const { utilities, layoutOptions } = parseLayoutAttrs(
    block.attributes,
    GRID_LAYOUT_KEYS,
  );

  const items = extractAllSectionAreaData(block.content || "", "gridItem");

  return {
    utilities,
    layoutOptions,
    items,
  };
};

/**
 * Build a `{% grid %}...{% endgrid %}` markup string from structured data.
 * Returns an empty string if there are no items.
 */
const buildGridBody = ({
  class: className,
  utilities,
  layoutOptions,
  attributes,
  items,
}) => {
  const gridItemsStr = items?.length
    ? items
        .map((item) => {
          const itemAttrs = njkAttrsStringFromSectionAreaData(item);
          return item.content
            ? `{% gridItem ${itemAttrs} %}
${item.content}
{% endgridItem %}`
            : "";
        })
        .filter(Boolean)
        .join("\n")
    : "";

  if (!gridItemsStr) return "";

  const attrsStr = buildLayoutAttrsString({
    class: className,
    utilities,
    layoutOptions,
    attributes,
  });

  return `{% grid ${attrsStr} %}
${gridItemsStr}
{% endgrid %}`;
};

/**
 * Strip a single surrounding `{% raw %}…{% endraw %}` pair (with optional
 * whitespace) from the captured body, so the editor stores only the meaningful
 * per-item markup. Returns `undefined` for empty/whitespace-only input.
 */
const stripRawTags = (content) => {
  if (typeof content !== "string") return undefined;
  const trimmed = content.trim();
  if (!trimmed) return undefined;
  const match = trimmed.match(/^\{%\s*raw\s*%\}([\s\S]*?)\{%\s*endraw\s*%\}$/);
  return match ? match[1].trim() : trimmed;
};

/**
 * Wrap the stored item template back into `{% raw %}…{% endraw %}` so the
 * paired `{% collection %}` shortcode receives it unrendered.
 */
const wrapInRawTags = (itemTemplate) => {
  const t = typeof itemTemplate === "string" ? itemTemplate.trim() : "";
  return t
    ? `
{% raw %}
${t}
{% endraw %}
`
    : "";
};

/**
 * Parse a collection area's body content and attributes into structured data.
 * Extracts collection-specific fields (collection, filters, sortCriterias, exclusions)
 * and layout options from the {% collection %} tag.
 */
const parseCollectionBody = ({ attributes, content }) => {
  const filters = extractJsonProperty(attributes, "filters") || [];
  const sortCriterias = extractJsonProperty(attributes, "sortCriterias") || [];

  // Extract collection-specific attrs first
  const { extracted: collectionSpecific, remaining: afterCollectionSpecific } =
    extractAttributes(attributes, [
      "collection",
      "filters",
      "sortCriterias",
      "exclusions",
      "keepVisible",
      "itemPartial",
    ]);

  // Then parse layout attrs from what remains — leftover raw attributes land
  // in `utilities.attributes`, `tag` in `utilities.tag`.
  const { utilities, layoutOptions } = parseLayoutAttrs(
    afterCollectionSpecific,
    COLLECTION_LAYOUT_KEYS,
  );
  // `itemPartial` was already pulled out into `collectionSpecific` above.
  const itemPartial = collectionSpecific.itemPartial;

  const keepVisible = collectionSpecific.keepVisible;

  const sortAndFilterOptions =
    filters.length ||
    sortCriterias.length ||
    collectionSpecific.exclusions ||
    keepVisible
      ? {
          filters,
          sortCriterias,
          exclusions: !!collectionSpecific.exclusions,
          ...(keepVisible ? { keepVisible } : {}),
        }
      : undefined;

  return {
    collection: collectionSpecific.collection,
    sortAndFilterOptions,
    utilities,
    itemPartial,
    itemTemplate: stripRawTags(content),
    layoutOptions,
  };
};

/**
 * Build the Nunjucks markup for a collection area from structured data.
 * Takes collection, sortAndFilterOptions, class, layoutOptions, and attributes
 * and returns the {% collection %} tag with proper attributes.
 */
const buildCollectionBody = ({
  collection,
  sortAndFilterOptions,
  class: className,
  utilities,
  itemPartial,
  itemTemplate,
  layoutOptions,
  attributes,
}) => {
  const { filters, sortCriterias, exclusions, keepVisible } =
    sortAndFilterOptions || {};

  const collAttrs = {
    collection: collection || "all",
    filters,
    exclusions,
    sortCriterias,
    keepVisible,
    ...(utilities?.tag ? { tag: utilities.tag } : {}),
    ...(layoutOptions || {}),
    class:
      [className, classListFromUtilities(utilities)]
        .filter(Boolean)
        .join(" ") || undefined,
    itemPartial,
  };
  const collAttrsStr = [
    njkAttrsStringFromObj(collAttrs),
    utilities?.attributes,
    attributes,
  ]
    .filter(Boolean)
    .join(", ");
  const body = wrapInRawTags(itemTemplate);

  return `{% collection ${collAttrsStr} %}${body}{% endcollection %}`;
};

/**
 * Parse a flow area's body content and attributes into structured data.
 * Extracts flow-specific fields (items, gap) and layout options from the {% flow %} tag.
 */
const parseFlowBody = (block) => {
  if (!block) return undefined;
  const { utilities, layoutOptions } = parseLayoutAttrs(
    block.attributes,
    FLOW_LAYOUT_KEYS,
  );

  const items = extractAllSectionAreaData(block.content || "", "flowItem");

  return {
    utilities,
    layoutOptions,
    items,
  };
};

/**
 * Build the Nunjucks markup for a flow area from structured data.
 * Takes items, class, layoutOptions, and attributes and returns the {% flow %} tag with proper attributes.
 */
const buildFlowBody = ({
  class: className,
  utilities,
  layoutOptions,
  attributes,
  items,
}) => {
  const flowItemsStr = items?.length
    ? items
        .map((item) => {
          const itemAttrs = njkAttrsStringFromSectionAreaData(item);
          return item.content
            ? `{% flowItem ${itemAttrs} %}
${item.content}
{% endflowItem %}`
            : "";
        })
        .filter(Boolean)
        .join("\n")
    : "";

  if (!flowItemsStr) return "";

  const attrsStr = buildLayoutAttrsString({
    class: className,
    utilities,
    layoutOptions,
    attributes,
  });

  return `{% flow ${attrsStr} %}
${flowItemsStr}
{% endflow %}`;
};

/**
 * Parse a reel area's body content and attributes into structured data.
 * Extracts reel-specific fields (items, itemWidth, height, gap, noBar) and layout options from the {% reel %} tag.
 */
const parseReelBody = (block) => {
  if (!block) return undefined;
  const { utilities, layoutOptions } = parseLayoutAttrs(
    block.attributes,
    REEL_LAYOUT_KEYS,
  );

  const items = extractAllSectionAreaData(block.content || "", "reelItem");

  return {
    utilities,
    layoutOptions,
    items,
  };
};

/**
 * Build the Nunjucks markup for a reel area from structured data.
 * Takes items, class, layoutOptions, and attributes and returns the {% reel %} tag with proper attributes.
 */
const buildReelBody = ({
  class: className,
  utilities,
  layoutOptions,
  attributes,
  items,
}) => {
  const reelItemsStr = items?.length
    ? items
        .map((item) => {
          const itemAttrs = njkAttrsStringFromSectionAreaData(item);
          return item.content
            ? `{% reelItem ${itemAttrs} %}
${item.content}
{% endreelItem %}`
            : "";
        })
        .filter(Boolean)
        .join("\n")
    : "";

  if (!reelItemsStr) return "";

  const attrsStr = buildLayoutAttrsString({
    class: className,
    utilities,
    layoutOptions,
    attributes,
  });

  return `{% reel ${attrsStr} %}
${reelItemsStr}
{% endreel %}`;
};

/**
 * Utility-class picker data (generated server-side and shipped via env.js).
 * `utilityTokenToPickerValue` maps each emitted class token to the
 * [group, value] pair that selects it, honoring a group's `classPrefix`
 * (e.g. palette relations store bare names like `main` and emit
 * `palette-main`). `parseSectionWrapper` uses it to route known utility
 * classes back into the `utilities` object on round-trips.
 */
const utilityTokenToPickerValue = new Map();
for (const group of utilityClassGroups || []) {
  const prefix = group.classPrefix || "";
  // Single-select groups (palette relation, width) store a scalar — extra
  // matched tokens of that group stay in the free-form `class`.
  const multi = (group.field?.multiple ?? group.multiple) !== false;
  for (const option of group.options || []) {
    utilityTokenToPickerValue.set(prefix + option.value, [
      group.name,
      option.value,
      multi,
    ]);
  }
}

// Keys inside the styles object that are NOT utility-class values: `tag`
// and `attributes` are emitted elsewhere and must never become class
// tokens. `class` is intentionally absent — its value IS class names and
// passes through to merge. Mirrors `NON_CLASS_KEYS` in utility-classes.js.
const NON_CLASS_KEYS = new Set(["tag", "attributes"]);

// Mirrors `classListFromUtilities` in utility-classes.js.
const classListFromUtilities = (utilities) => {
  if (!utilities || typeof utilities !== "object") return "";
  const prefixByGroup = new Map(
    (utilityClassGroups || []).map((g) => [g.name, g.classPrefix || ""]),
  );
  const tokens = Object.entries(utilities).flatMap(([key, value]) => {
    if (NON_CLASS_KEYS.has(key)) return [];
    const prefix = prefixByGroup.get(key) ?? "";
    return (Array.isArray(value) ? value : [value])
      .filter((v) => typeof v === "string" && v.trim())
      .map((v) => (v.startsWith(prefix) ? v : prefix + v));
  });
  return [...new Set(tokens)].join(" ");
};

// `utilitiesField` is imported from `./env.js` — serialized verbatim from
// `utility-classes.js`, so the browser never mirrors it. This derives
// variants of that canonical "Styles & Attributes" object field (rename,
// relabel, or drop the Tag select where a tag override cannot apply).
const commonAttributesField = (overrides = {}) => {
  const { withTag = true, ...rest } = overrides;
  return {
    ...utilitiesField,
    ...rest,
    fields: withTag
      ? utilitiesField.fields
      : utilitiesField.fields.filter((f) => f.name !== "tag"),
  };
};

/**
 * Split a class attribute value into picker `utilities` (catalog tokens
 * routed to their group — single-select groups keep only the first match)
 * and the leftover free-form `class` string. Returns only present keys.
 */
const splitClassTokens = (classString) => {
  const utilities = {};
  const freeClasses = [];
  for (const token of (classString || "").split(/\s+/).filter(Boolean)) {
    const route = utilityTokenToPickerValue.get(token);
    if (route && route[2]) {
      (utilities[route[0]] ??= []).push(route[1]);
    } else if (route && !(route[0] in utilities)) {
      utilities[route[0]] = route[1];
    } else {
      freeClasses.push(token);
    }
  }
  return {
    ...(freeClasses.length ? { class: freeClasses.join(" ") } : {}),
    ...(Object.keys(utilities).length ? { utilities } : {}),
  };
};

/**
 * Parse an element's njk attribute string into the unified styles object:
 * `{ <group>: [value, …] | value, class?, tag?, attributes? }` — class
 * tokens route to picker groups, `tag` becomes a first-class key and any
 * leftover raw attributes keep verbatim. Returns `undefined` when empty.
 */
const stylesFromAttrString = (attrsString) => {
  const { extracted, remaining } = extractAttributes(attrsString || "", [
    "class",
    "tag",
  ]);
  const { class: freeClass, utilities } = splitClassTokens(extracted?.class);
  const styles = {
    ...(utilities || {}),
    ...(freeClass ? { class: freeClass } : {}),
    ...(extracted?.tag ? { tag: extracted.tag } : {}),
    ...(remaining ? { attributes: remaining } : {}),
  };
  return Object.keys(styles).length ? styles : undefined;
};

/**
 * Parse a section's outer-tag attribute string into the flat `sectionWrapper`
 * styles object: `{ <group>: [value, …] | value, class?, tag?, attributes? }`.
 */
const parseSectionWrapper = (attrsString) =>
  stylesFromAttrString(attrsString) || {};

/**
 * Build the section's outer-tag attribute string from `sectionWrapper` data —
 * `tag="x", class="…", <raw attrs>`. The `utilities` key is still read for
 * the legacy nested shape (`sectionWrapper.utilities.*`).
 */
const buildSectionWrapperString = (sectionWrapper) => {
  const { tag, attributes, utilities, ...rest } = sectionWrapper || {};
  // `rest` holds group keys + the free-form `class` (new flat shape);
  // `utilities` covers the legacy nested shape.
  const merged = classListFromUtilities({ ...rest, ...(utilities || {}) });
  return [
    tag ? `tag="${tag}"` : "",
    merged ? `class="${merged}"` : "",
    attributes || "",
  ]
    .filter(Boolean)
    .join(", ");
};

/**
 * Shared CMS field definition for the section wrapper — the flat styles
 * object applying to the OUTER section element (e.g. `{% sectionGrid %}`),
 * as opposed to the inner layout element (e.g. `{% grid %}`). Collapsed by
 * default since it is rarely edited.
 */
const sectionWrapperField = commonAttributesField({
  name: "sectionWrapper",
  label: "Section Styles & Attributes",
  hint: "Utility classes, custom class, tag and raw attributes applied to the outer section element",
  i18n: true,
});

const parsePartialSyntax = (match) => {
  // Parse the arguments from the captured string
  const partialSlug = match[1];
  // argumentString is in the form of `, {some: "value"}, "njk,md"`
  const argumentsString = match[2];
  const trimmedArgsString = argumentsString.replace(/^\s*,\s*/, "");

  let data = undefined;
  let templateEngineOverride = undefined;

  // Match object followed by optional string
  // Object: starts with { and ends with } (handles nested structures)
  // String: quoted string after the object
  const objectMatch = trimmedArgsString.match(
    /^(\{[\s\S]*?\})(?:\s*,\s*["']([^"']+)["'])?$/,
  );

  if (objectMatch) {
    try {
      // Use Function constructor to safely evaluate JS object literal (not just JSON)
      data = new Function("return " + objectMatch[1])();
    } catch (e) {
      console.log("Error parsing data object:", e);
    }
    if (objectMatch[2]) {
      templateEngineOverride = objectMatch[2];
    }
  }

  return {
    partialSlug,
    data,
    templateEngineOverride,
  };
};

const stringifyPartial = (data, ext = ".md", scName = "partial") => {
  const parts = [`"${data.partialSlug}${ext}"`];

  const hasData = data.data && Object.keys(data.data).length > 0;
  const hasOverride = data.templateEngineOverride;

  if (hasData) {
    parts.push(JSON.stringify(data.data));
  } else if (hasOverride) {
    parts.push("{}");
  }

  if (hasOverride) {
    parts.push(`"${data.templateEngineOverride}"`);
  }

  return `{% ${scName} ${parts.join(", ")} %}`;
};

const imageFields = [
  {
    name: "src",
    label: "Image",
    widget: "image",
    required: true,
  },
  {
    name: "alt",
    label: "Alt Text",
    widget: "string",
    required: false,
    hint: "~125 characters max; Be specific, concise, focused on the image purpose, avoid redundant phrases like 'image of…'",
  },
  {
    name: "title",
    label: "Title",
    widget: "string",
    required: false,
  },
  {
    name: "width",
    label: "Width",
    widget: "number",
    value_type: "int",
    required: false,
    hint: "In px; Leave empty for auto; Useful for image optimization when not full width.",
  },
  {
    name: "aspectRatio",
    label: "Aspect Ratio",
    widget: "select-other",
    options: [
      { label: "Square (1)", value: "1" },
      { label: "Landscape (4/3)", value: "4/3" },
      { label: "Portrait (3/4)", value: "3/4" },
      { label: "Widescreen (16/9)", value: "16/9" },
      { label: "Ultrawide (18/5)", value: "18/5" },
      { label: "Golden (1.6180/1)", value: "1.6180/1" },
    ],
    other_widget: "string",
    hint: "Width / Height — pick a preset or 'Other' to enter a custom ratio (e.g. 1.78, 2.39, 21/9).",
    required: false,
  },
  {
    name: "loading",
    label: "Loading",
    widget: "select",
    options: [
      { value: "", label: "Default" },
      { value: "lazy", label: "Lazy" },
      { value: "eager", label: "Eager" },
    ],
    required: false,
    hint: "Select 'Eager' for images that are visible in the initial viewport;",
  },
  {
    name: "rawAttrs",
    label: "Other Image Attributes",
    widget: "string",
    required: false,
  },
];

// Section fields
const sectionHeaderField = (parentCompName) => ({
  name: "header",
  label: "Section Header",
  widget: "object",
  required: false,
  // collapsed: true,
  i18n: true,
  summary: "{{content | truncate(50)}}",
  fields: [
    {
      name: "content",
      label: "Header Content",
      widget: "richtext",
      required: false,
      i18n: true,
      // editor_components: ec(parentCompName),
    },
    {
      ...utilitiesField,
      label: "Header Styles & Attributes",
    },
  ],
});
const sectionFooterField = (parentCompName) => ({
  name: "footer",
  label: "Section Footer",
  widget: "object",
  required: false,
  // collapsed: true,
  i18n: true,
  summary: "{{content | truncate(50)}}",
  fields: [
    {
      name: "content",
      label: "Footer Content",
      widget: "richtext",
      required: false,
      i18n: true,
      // editor_components: ec(parentCompName),
    },
    {
      ...utilitiesField,
      label: "Footer Styles & Attributes",
    },
  ],
});

// Layout options
const layoutTypeNone = {
  name: "layout-none",
  label: "No Layout",
  required: false,
  fields: [],
};
const layoutTypeGridFluid = {
  name: "grid-fluid",
  // label: "Fluid Grid: Fluid sized blocks wrap automatically",
  label: "Fluid Grid",
  required: false,
  fields: [
    {
      name: "columns",
      label: "Columns",
      widget: "number",
      hint: "The number of columns on large screens [note: can be overwritten with a custom variable widthColumnMin defining a min column size in CSS units]",
      required: false,
    },
    {
      name: "gap",
      label: "Gap",
      widget: "string",
      hint: "The gap between blocks (e.g. 1em [default], var(--step-2) [fluid type scale], 0 [no gap])",
      required: false,
    },
  ],
};
const layoutTypeSwitcher = {
  name: "switcher",
  // label: "Switcher: Switch from side by side to vertical display",
  label: "Switcher (Symmetrical Columns)",
  required: false,
  hint: "Switch between side by side and vertical display based on section width",
  fields: [
    {
      name: "widthWrap",
      label: "Width Wrap",
      widget: "string",
      hint: "Section width to switch from side by side to vertical display. (e.g. var(--width-prose) [default], 30rem, 800px, 0px [no wrap])",
      required: false,
    },
    {
      name: "gap",
      label: "Gap",
      widget: "string",
      hint: "The gap between blocks (e.g. 1em [default], var(--step-2) [fluid type scale], 0 [no gap])",
      required: false,
    },
  ],
};
const layoutTypeFixedFluid = {
  name: "fixedFluid",
  label: "Fixed-Fluid (Asymmetrical Columns)",
  collapsed: true,
  // icon: "vertical_split", // Would be nice
  fields: [
    {
      name: "fixedSide",
      label: "Small Column Side",
      widget: "select",
      hint: "The position of the small column.",
      required: true,
      default: "fixedLeft",
      options: [
        { value: "fixedLeft", label: "Left" },
        { value: "fixedRight", label: "Right" },
      ],
    },
    {
      name: "widthFixed",
      label: "Small Column Width",
      widget: "string",
      hint: "The width of the small column. (e.g. 20rem, 800px, 0px [no wrap])",
      required: false,
    },
    {
      name: "widthFluidMin",
      label: "Wide Column Min Width",
      widget: "string",
      hint: "The minimum width of the wide column. (e.g. 50% [default], 30rem, 800px, 0px [no wrap])",
      required: false,
    },
    {
      name: "gap",
      label: "Gap",
      widget: "string",
      hint: "The gap between columns (e.g. 1em [default], var(--step-2) [fluid type scale], 0 [no gap])",
      required: false,
    },
  ],
};
const layoutTypeCluster = {
  name: "cluster",
  label: "Cluster",
  collapsed: true,
  fields: [
    {
      name: "gap",
      label: "Gap",
      widget: "string",
      hint: "The gap between blocks (e.g. 1em [default], var(--step-2) [fluid type scale], 0 [no gap])",
      required: false,
    },
  ],
};
const layoutTypeFauxMasonry = {
  name: "faux-masonry",
  label: "Faux Masonry (CSS columns)",
  collapsed: true,
  hint: "Items flow top-to-bottom within each column (Pinterest-style). Reading order runs down each column, not across rows — use where visual balance matters more than sequence.",
  fields: [
    {
      name: "widthColumnMin",
      label: "Min Column Width",
      widget: "string",
      required: false,
      hint: "CSS length (e.g. 24.9rem). Columns are at least this wide and stretch to fill. Leave empty to use the default (24.9rem) or to set an exact column count below.",
    },
    {
      name: "columns",
      label: "Column Count",
      widget: "number",
      required: false,
      hint: "Alone: exactly this many columns. Combined with Min Column Width: an upper cap on how many columns can fit.",
    },
    {
      name: "gap",
      label: "Gap",
      widget: "string",
      required: false,
      hint: "The gap between columns (e.g. 1em [default], var(--step-2) [fluid type scale], 0 [no gap])",
    },
  ],
};
const layoutTypeFlow = {
  name: "flow",
  label: "Flow",
  collapsed: true,
  fields: [
    {
      name: "gap",
      label: "Gap",
      widget: "string",
      hint: "The gap between blocks (e.g. 1em [default], var(--step-2) [fluid type scale], 0 [no gap])",
      required: false,
    },
  ],
};
const layoutTypeReel = {
  name: "reel",
  label: "Reel",
  collapsed: true,
  fields: [
    {
      name: "itemWidth",
      label: "Item Width",
      widget: "string",
      hint: "The width of each child element (e.g. 20rem, 300px)",
      required: false,
    },
    {
      name: "height",
      label: "Height",
      widget: "string",
      hint: "The height of the parent (Reel) element (e.g. 20rem, 300px)",
      required: false,
    },
    {
      name: "gap",
      label: "Gap",
      widget: "string",
      hint: "The gap between reel items (e.g. 1em [default], var(--step-2) [fluid type scale], 0 [no gap])",
      required: false,
    },
    {
      name: "noBar",
      label: "Hide Scrollbar",
      widget: "boolean",
      hint: "Whether to hide the scrollbar",
      default: false,
      required: false,
    },
  ],
};

const emailRe = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

const parseMailto = (href) => {
  const qIndex = href.indexOf("?");
  const addr = qIndex === -1 ? href : href.slice(0, qIndex);
  if (!emailRe.test(addr)) return null;
  const advanced = { cc: "", bcc: "", subject: "", body: "" };
  let hasAdvanced = false;
  if (qIndex !== -1) {
    for (const [k, v] of new URLSearchParams(href.slice(qIndex))) {
      if (k in advanced) {
        advanced[k] = v;
        hasAdvanced = true;
      }
    }
  }
  return { type: "email", url: addr, ...(hasAdvanced ? { advanced } : {}) };
};

export const link = {
  id: "link",
  label: "Link",
  icon: "link",
  mode: "dialog",
  trigger: "button",
  summary:
    "🔗 {{content | truncate(20)}}{{content | ternary(': ', '')}}{{linkType.url | truncate(30)}}",
  fields: [
    {
      name: "linkType",
      label: "Link Type",
      widget: "object",
      required: true,
      i18n: true,
      types: [
        {
          name: "pages",
          label: "Page",
          fields: [
            {
              name: "url",
              label: "Select Page",
              widget: "relation",
              collection: "pages",
              required: true,
            },
            {
              name: "anchor",
              label: "Anchor",
              widget: "string",
              // type: "url", // NOTE: might be useful but not working currently
              required: false,
              hint: "Optional anchor. Link to any title by copy-pasting it here",
            },
            {
              name: "newTab",
              label: "Open link in new tab",
              widget: "boolean",
              required: false,
              default: false,
            },
          ],
        },
        ...activeCollections.map((collection) => ({
          name: collection.name,
          label:
            collection.label_singular || collection.label || collection.name,
          fields: [
            {
              name: "url",
              label:
                "Select " + collection.label_singular ||
                collection.label ||
                collection.name,
              widget: "relation",
              collection: collection.name,
              required: true,
            },
            {
              name: "anchor",
              label: "Anchor",
              widget: "string",
              // type: "url", // NOTE: might be useful but not working currently
              required: false,
              hint: "Optional anchor. Link to any title by copy-pasting it here",
            },
            {
              name: "newTab",
              label: "Open link in new tab",
              widget: "boolean",
              required: false,
              default: false,
            },
          ],
        })),
        {
          name: "external",
          label: "External Link",
          fields: [
            {
              name: "url",
              label: "URL",
              widget: "string",
              required: true,
              default: "https://",
            },
            {
              name: "newTab",
              label: "Open link in new tab",
              widget: "boolean",
              required: false,
              default: false,
            },
          ],
        },
        {
          name: "email",
          label: "Email",
          fields: [
            {
              name: "url",
              label: "Email address",
              widget: "string",
              required: true,
            },
            {
              name: "advanced",
              label: "Advanced options",
              widget: "object",
              required: false,
              i18n: true,
              fields: [
                {
                  name: "cc",
                  label: "CC",
                  widget: "string",
                  required: false,
                  i18n: true,
                },
                {
                  name: "bcc",
                  label: "BCC",
                  widget: "string",
                  required: false,
                  i18n: true,
                },
                {
                  name: "subject",
                  label: "Email subject",
                  widget: "string",
                  required: false,
                  i18n: true,
                },
                {
                  name: "body",
                  label: "Body",
                  widget: "text",
                  required: false,
                  i18n: true,
                },
              ],
            },
          ],
        },
        {
          name: "file",
          label: "File",
          fields: [
            {
              name: "url",
              label: "Select File",
              widget: "file",
              required: true,
              multiple: false,
              // TODO: ⚠️ Overriding media_folder and public_folder does not work!
              media_folder: `/${CONTENT_DIR}/_files`,
              public_folder: "/assets/files",
            },
            {
              name: "download",
              label: "Download",
              hint: "Opens a download prompt instead of opening the file in the browser",
              widget: "boolean",
              required: false,
              default: false,
            },
            {
              name: "newTab",
              label: "Open link in new tab",
              widget: "boolean",
              required: false,
              default: false,
            },
          ],
        },
      ],
    },
    {
      name: "text",
      label: "Text",
      widget: "hidden",
      required: false,
      hint: "Optional text to display for the link",
    },
    {
      name: "content",
      label: "Content",
      widget: "richtext",
      minimal: true,
      // multiline: false, // NOTE: This blocks <br> as well which we don't want
      buttons: ["bold", "italic", "strikethrough", "code"],
      editor_components: ["icon", "imageShortcode"],
      required: false,
      hint: "Optional content to display for the link. Defaults to internal page name or link URL. Only single line break allowed.",
    },
    {
      name: "otherAttrs",
      label: "Other raw attributes",
      widget: "hidden",
      required: false,
    },
  ],
  // pattern: /{% link\s+(.*?)\s*%}/,
  pattern: /{%\s*link\s*([^>]*?)\s*%}(.*?){%\s*endlink\s*%}/,
  onInsert: ({ selectedText, selectedMarkdown }) => {
    const selected = selectedMarkdown || selectedText;
    // TODO: Ideally, we need to detect if the link is internal or external but for now we'll assume external
    // [content](url) -> {% link url="url", type="external" %}content{% endlink %}
    const mdLink = selected.match(
      /^\\?\[((?:\\(?!\])|[^\]\\])*)\\?\]\(\s*(<[^>]*>|[^\s)]+)(?:\s+["'][^"']*["'])?\s*\)$/,
    );
    if (mdLink) {
      const url = mdLink[2].replace(/^<|>$/g, "");
      const mailto = /^mailto:/i.test(url) ? parseMailto(url.slice(7)) : null;
      const email = emailRe.test(url) ? { type: "email", url } : null;
      return {
        content: mdLink[1],
        linkType: mailto || email || { type: "external", url },
      };
    }
    const mailto = /^mailto:/i.test(selected)
      ? parseMailto(selected.slice(7))
      : null;
    if (mailto) return { content: "", linkType: mailto };
    if (emailRe.test(selected.trim())) {
      return {
        content: "",
        linkType: { type: "email", url: selected.trim() },
      };
    }
    return { content: selected };
  },
  fromBlock: function (match) {
    const argumentsString = match[1] || "";

    const { extracted, remaining: otherAttrs } = extractAttributes(
      argumentsString,
      [
        "text",
        "content",
        "url",
        "anchor",
        "download",
        "newTab",
        "linkType",
        "type",
        "collection",
        "cc",
        "bcc",
        "subject",
        "body",
      ],
    );

    const text = extracted.text || "";
    const content = String(match[2] || extracted.content || text).replace(
      /<br\s*\/?>/gi,
      "\n",
    );
    const url = extracted.url || "";
    const anchor = extracted.anchor || "";
    const download = extracted.download ?? false;
    const newTab = extracted.newTab ?? false;
    const linkType = extracted.linkType || "";
    let type = extracted.type || linkType || "";
    let collection = extracted.collection || "";
    const cc = extracted.cc || "";
    const bcc = extracted.bcc || "";
    const subject = extracted.subject || "";
    let body = fromQuotableString(extracted.body || "");

    function isFileUrl(urlString) {
      try {
        // Use a dummy base for relative URLs
        const url = new URL(urlString, "http://x");
        const pathname = url.pathname;

        if (pathname.endsWith("/")) return false;

        return /\.\w{2,5}$/i.test(pathname);
      } catch {
        return false;
      }
    }

    if (!type) {
      // Attribute a type if it is not provided
      if (url.startsWith("http") || url.startsWith("www.")) {
        type = "external";
      } else if (emailRe.test(url)) {
        type = "email";
      } else if (isFileUrl(url)) {
        type = "file";
      } else {
        type = "external";
      }
    }

    if (type == "internal") {
      collection = collection || "pages";
    }

    let advanced;

    if (cc || bcc || subject || body) {
      advanced = {
        cc,
        bcc,
        subject,
        body,
      };
    }

    return {
      linkType: {
        type: type === "internal" ? collection : type,
        url,
        anchor,
        download,
        newTab,
        ...(type === "email" && advanced ? { advanced } : {}),
      },
      // text: text || "",
      content: content || "",
      otherAttrs,
    };
  },

  toBlock: function (data) {
    const content = String(data?.content || data?.text || "")
      .replace(/\\?\s*\r?\n+\s*/g, "<br>")
      // `{\%` keeps the tag literal at the nunjucks and markdown layers;
      // a raw `{% link`/`{% endlink` inside content would truncate the parse
      .replace(/\{%(\s*(?:end)?link)/g, "{\\%$1");
    let type = data?.linkType?.type;
    const url = data?.linkType?.url;
    const anchor = data?.linkType?.anchor;
    const download = data?.linkType?.download;
    const newTab = data?.linkType?.newTab;
    const advanced = data?.linkType?.advanced || {};
    const { cc, bcc, subject, body } = advanced;
    const otherAttrs = data?.otherAttrs;
    const otherAttrsString = otherAttrs?.trim() ? `, ${otherAttrs}` : "";

    let attrsStr = "";

    if (type === "external") {
      attrsStr = njkAttrsStringFromObj({ url, type, download, newTab });
    } else if (type === "email") {
      attrsStr = njkAttrsStringFromObj({
        url,
        type,
        cc,
        bcc,
        subject,
        body: toQuotableString(body),
      });
    } else if (type === "file") {
      attrsStr = njkAttrsStringFromObj({
        url,
        type,
        download,
        newTab,
      });
    } else {
      attrsStr = njkAttrsStringFromObj({
        url,
        anchor,
        type: "internal",
        collection: type,
        newTab,
      });
    }

    return `{% link ${attrsStr}${otherAttrsString} %}${content || ""}{% endlink %}`;
  },

  // toPreview: (data) => {
  //   const content = data?.content || data?.text || "";
  //   let type = data?.linkType?.type;
  //   const url = data?.linkType?.url;
  //   const isInternal =
  //     type !== "external" && type !== "email" && type !== "file";
  //   // For internal link, lead to the relevant page in the CMS
  //   const href = isInternal
  //     ? `/admin/#/collections/pages/entries/${type}/${url}`
  //     : url;

  //   return `<a href="${href}">${content || url}${isInternal ? ` <sup>🢱${url}</sup>` : ""}</a>`;
  // },
};

export const icon = {
  id: "icon",
  label: "Icon",
  icon: "triangle_circle",
  mode: "dialog",
  trigger: "button",
  summary: "🔅 {{icon.iconLib.iconName}}",
  fields: [
    {
      name: "icon",
      label: "Icon",
      widget: "object",
      required: true,
      collapsed: true,
      i18n: true,
      summary:
        "{{iconLib.type}} : {{iconLib.iconName}}  {{size}} {{class}} {{otherAttrs}}",
      hint: "Choose between [Simple Icons](https://simpleicons.org/) or [Tabler Icons](https://tabler.io/icons)",
      fields: [
        {
          name: "iconLib",
          label: "Icon Library",
          widget: "object",
          required: true,
          collapsed: false,
          i18n: true,
          // summary:
          //   "'{{name}}' ({{type}}): {{weights}} {{styles}} {{subsets}}",
          hint: "Choose between ",
          types: [
            ...iconLibs.map((libName) => ({
              name: libName,
              label: libName,
              widget: "object",
              required: true,
              collapsed: true,
              i18n: true,
              fields: [
                {
                  name: "iconName",
                  label: "Icon Name",
                  widget: "select",
                  required: true,
                  options: iconLists[libName],
                  ...(libName === "simple" && {
                    hint: "Select an icon from https://simpleicons.org/",
                  }),
                  ...((libName === "tablerOutline" ||
                    libName === "tablerFilled") && {
                    hint: "Select an icon from https://tabler.io/icons",
                  }),
                },
              ],
            })),
          ],
        },
        { name: "size", label: "Size", widget: "string", required: false },
        commonAttributesField({ withTag: false }),
      ],
    },
  ],
  // Match example: {% icon "tablerOutline:layout-bottombar", width="50", height="50", class="", ...other attrs %}
  pattern: /{% icon\s+"([^"]+)"(.*?)\s*%}/,
  fromBlock: function (match) {
    const iconId = match[1] || "";
    let [iconLib = "", iconName = ""] = iconId.split(":");
    if (!iconName) {
      iconName = iconLib;
      for (const libName of iconLibs) {
        if (iconLists[libName].includes(iconName)) {
          iconLib = libName;
          break;
        }
      }
    }
    const argumentsString = match[2] || "";

    // Extract named values from the remaining string
    const size = extractQuotedString(argumentsString, "width") || "";
    const className = extractQuotedString(argumentsString, "class") || "";

    // Clean up otherAttrs by removing a leading comma and the attributes we've already parsed
    const otherAttrs = argumentsString
      .replace(/^\s*,\s*/, "")
      .replace(/(width|height|class)="[^"]*"(?:\s*,)?/g, "")
      .trim();

    const { class: freeClass, utilities } = splitClassTokens(className);
    const styles = {
      ...(utilities || {}),
      ...(freeClass ? { class: freeClass } : {}),
      ...(otherAttrs ? { attributes: otherAttrs } : {}),
    };
    return {
      icon: {
        iconLib: { type: iconLib, iconName: iconName },
        // iconName,
        size,
        ...(Object.keys(styles).length ? { utilities: styles } : {}),
      },
    };
  },
  toBlock: function (data) {
    const iconLib = data?.icon?.iconLib?.type;
    const iconName = data?.icon?.iconLib?.iconName;
    const size = data?.icon?.size;
    const className = [
      data?.icon?.class,
      classListFromUtilities(data?.icon?.utilities),
    ]
      .filter(Boolean)
      .join(" ");
    const otherAttrs =
      data?.icon?.utilities?.attributes ?? data?.icon?.otherAttrs;

    const parts = [`"${iconLib}:${iconName}"`];

    if (size) {
      parts.push(`width="${size}"`, `height="${size}"`);
    }
    if (className) {
      parts.push(`class="${className}"`);
    }
    if (otherAttrs) {
      parts.push(otherAttrs);
    }

    return `{% icon ${parts.join(", ")} %}`;
  },

  // toPreview: (data) => `<span>ICON</span>`,
};

export const imageShortcode = {
  id: "imageShortcode",
  label: "Image",
  icon: "image",
  trigger: "button",
  // summary:
  //   "🖼️ {{attributes.alt | truncate(20)}}{{attributes.alt | ternary(': ', '')}}{{src | truncate(30)}}",
  fields: [
    {
      name: "src",
      label: "Image",
      widget: "image",
      required: true,
    },
    {
      name: "attributes",
      label: "Attributes",
      widget: "object",
      required: true,
      collapsed: true,
      i18n: true,
      summary: "{{alt}}",
      fields: [
        {
          name: "alt",
          label: "Alt Text",
          widget: "string",
          required: false,
        },
        {
          name: "aspectRatio",
          label: "Aspect Ratio",
          widget: "select-other",
          options: [
            { label: "Square (1)", value: "1" },
            { label: "Landscape (4/3)", value: "4/3" },
            { label: "Portrait (3/4)", value: "3/4" },
            { label: "Widescreen (16/9)", value: "16/9" },
            { label: "Ultrawide (18/5)", value: "18/5" },
            { label: "Golden (1.6180/1)", value: "1.6180/1" },
          ],
          other_widget: "string",
          hint: "Width / Height — pick a preset or 'Other' to enter a custom ratio (e.g. 1.78, 2.39, 21/9).",
          required: false,
        },
        {
          name: "width",
          label: "Width (px)",
          widget: "number",
          value_type: "int",
          required: false,
          hint: "Leave empty for auto; Useful for image optimization when not full width.",
        },
        commonAttributesField({ withTag: false }),
        {
          name: "advanced",
          label: "Advanced Attributes",
          widget: "object",
          required: false,
          collapsed: true,
          i18n: true,
          fields: [
            {
              name: "id",
              label: "Id",
              widget: "string",
              required: false,
            },
            {
              name: "title",
              label: "Title",
              widget: "string",
              required: false,
            },
            {
              name: "loading",
              label: "Loading",
              widget: "select",
              options: [
                { value: "", label: "Default" },
                { value: "lazy", label: "Lazy" },
                { value: "eager", label: "Eager" },
              ],
              required: false,
            },
            {
              name: "objectPosition",
              label: "Image Position",
              widget: "string",
              required: false,
              hint: "Position the image vertically and horizontally with CSS object-position (e.g., 'center', 'top left', 'center 75%')",
            },
            {
              name: "objectFit",
              label: "Object Fit",
              widget: "select",
              options: [
                { value: "", label: "Default (cover)" },
                { value: "cover", label: "Cover" },
                { value: "contain", label: "Contain" },
                { value: "fill", label: "Fill" },
                { value: "scale-down", label: "Scale Down" },
                { value: "none", label: "None" },
              ],
              required: false,
              hint: "How the image fits its box (CSS object-fit); default is cover.",
            },
            {
              name: "noLqip",
              label: "No LQIP",
              widget: "boolean",
              required: false,
              hint: "Skip the low-quality placeholder background for this image.",
            },
            {
              name: "wrapper",
              label: "Wrapper",
              widget: "string",
              required: false,
              hint: "HTML tag to wrap the image in; Leave empty for none;",
            },
          ],
        },
      ],
    },
  ],
  pattern: /{% image\s+(.*?)\s*%}/,
  fromBlock: function (match) {
    // Parse the arguments from the captured string
    const argumentsString = match[1];
    // Currently in this form:
    // {% image src="path/to/image.jpg", alt="Description", width="800" %}
    const { extracted, remaining: imgAttrs } = extractAttributes(
      argumentsString,
      [
        "src",
        "alt",
        "aspectRatio",
        "width",
        "class",
        "id",
        "title",
        "loading",
        "objectPosition",
        "objectFit",
        "noLqip",
        "wrapper",
      ],
    );
    const {
      src,
      alt,
      aspectRatio,
      width,
      class: className,
      id,
      title,
      loading,
      objectPosition,
      objectFit,
      noLqip,
      wrapper,
    } = extracted;

    const { class: freeClass, utilities } = splitClassTokens(className);
    const styles = {
      ...(utilities || {}),
      ...(freeClass ? { class: freeClass } : {}),
      ...(imgAttrs ? { attributes: imgAttrs } : {}),
    };
    return {
      src,
      attributes: {
        ...(alt && { alt }),
        ...(aspectRatio && { aspectRatio }),
        ...(width && { width }),
        ...(Object.keys(styles).length ? { utilities: styles } : {}),
        advanced: {
          ...(id && { id }),
          ...(title && { title }),
          ...(loading && { loading }),
          ...(objectPosition && { objectPosition }),
          ...(objectFit && { objectFit }),
          ...(noLqip && { noLqip }),
          ...(wrapper && { wrapper }),
        },
      },
    };
  },
  toBlock: function (data) {
    const { src, attributes } = data;
    const { alt, aspectRatio, width, utilities, advanced } = attributes || {};
    const { id, title, loading, objectPosition, objectFit, noLqip, wrapper } =
      advanced || {};
    const mergedImageClass = classListFromUtilities(utilities);
    const rawAttrs = utilities?.attributes;

    const attrs = {
      src,
      ...(alt && { alt }),
      ...(aspectRatio && { aspectRatio }),
      ...(width && { width }),
      ...(mergedImageClass && { class: mergedImageClass }),
      ...(id && { id }),
      ...(title && { title }),
      ...(loading && { loading }),
      ...(objectPosition && { objectPosition }),
      ...(objectFit && { objectFit }),
      ...(noLqip && { noLqip }),
      ...(wrapper && { wrapper }),
    };
    const attrsStr = njkAttrsStringFromObj(attrs);

    return `{% image ${attrsStr}${rawAttrs ? ", " + rawAttrs : ""} %}`;
  },
  // toPreview: function () {
  //   return `<img src="{{src}}" alt="{{alt}}" width="300" />`;
  // },
};

export const gallery = {
  id: "gallery",
  label: "Gallery",
  icon: "photo_library",
  trigger: "button",
  fields: [
    {
      name: "images",
      label: "Images",
      widget: "image",
      required: true,
      multiple: true,
    },
    {
      name: "imageOptions",
      label: "Image Options",
      hint: "Applied to every image in the gallery.",
      widget: "object",
      required: false,
      collapsed: true,
      i18n: true,
      fields: [
        {
          name: "aspectRatio",
          label: "Aspect Ratio",
          widget: "select-other",
          options: [
            { label: "Square (1)", value: "1" },
            { label: "Landscape (4/3)", value: "4/3" },
            { label: "Portrait (3/4)", value: "3/4" },
            { label: "Widescreen (16/9)", value: "16/9" },
            { label: "Ultrawide (18/5)", value: "18/5" },
            { label: "Golden (1.6180/1)", value: "1.6180/1" },
          ],
          other_widget: "string",
          hint: "Width / Height — pick a preset or 'Other' to enter a custom ratio (e.g. 1.78, 2.39, 21/9).",
          required: false,
        },
        {
          name: "width",
          label: "Width (px)",
          widget: "number",
          value_type: "int",
          required: false,
          hint: "Leave empty for auto; Useful for image optimization when not full width.",
        },
        {
          name: "loading",
          label: "Loading",
          widget: "select",
          options: [
            { value: "", label: "Default" },
            { value: "lazy", label: "Lazy" },
            { value: "eager", label: "Eager" },
          ],
          required: false,
          hint: "Select 'Eager' for images that are visible in the initial viewport;",
        },
        {
          name: "objectFit",
          label: "Object Fit",
          widget: "select",
          options: [
            { value: "", label: "Default (cover)" },
            { value: "cover", label: "Cover" },
            { value: "contain", label: "Contain" },
            { value: "fill", label: "Fill" },
            { value: "scale-down", label: "Scale Down" },
            { value: "none", label: "None" },
          ],
          required: false,
          hint: "How the image fits its box (CSS object-fit); default is cover.",
        },
        {
          name: "wrapper",
          label: "Wrapper",
          widget: "string",
          required: false,
          hint: "HTML tag wrapping every image; leave empty for the gallery default (div).",
        },
      ],
    },
    {
      name: "layoutOptions",
      label: "Layout Options",
      hint: "Manually select a layout and related options",
      widget: "object",
      required: false,
      collapsed: true,
      i18n: true,
      types: [
        layoutTypeFlow,
        layoutTypeSwitcher,
        layoutTypeFixedFluid,
        layoutTypeGridFluid,
        layoutTypeCluster,
        layoutTypeFauxMasonry,
        layoutTypeReel,
        layoutTypeNone,
      ],
    },
    {
      ...utilitiesField,
      label: "Gallery Styles & Attributes",
    },
  ],
  pattern:
    /^{%\s*gallery\s*([^>]*?)\s*%}\s*([\S\s]*?)\s*{%\s*endgallery\s*%}$/ms,
  fromBlock: function (match) {
    const { utilities, layoutOptions } = parseLayoutAttrs(
      match[1],
      GALLERY_LAYOUT_KEYS,
    );
    const imageTags = [
      ...(match[2] || "").matchAll(/{%\s*image\s+([^%]*?)\s*%}/g),
    ];
    const images = [];
    let imageOptions;
    for (const m of imageTags) {
      const { extracted } = extractAttributes(m[1], [
        "src",
        ...GALLERY_IMAGE_KEYS,
      ]);
      const { src, ...opts } = extracted;
      if (src) images.push(src);
      // Shared options: first tag carrying any of them wins — hand-edited
      // per-image values collapse to the shared set on re-save.
      if (!imageOptions && Object.keys(opts).length) imageOptions = opts;
    }

    return {
      images,
      ...(utilities ? { utilities } : {}),
      layoutOptions,
      ...(imageOptions ? { imageOptions } : {}),
    };
  },
  toBlock: function (data) {
    const galleryAttrs = buildLayoutAttrsString({
      utilities: data?.utilities,
      layoutOptions: data?.layoutOptions,
    });
    const imgOptsStr = njkAttrsStringFromObj(data?.imageOptions || {});
    // Bare image tags: `_gallery` wraps each item in `galleryItemWrapper`
    // ("div" by default) at render; an explicit imageOptions.wrapper is
    // emitted here per-tag and self-wraps instead.
    const images = (data?.images || [])
      .filter(Boolean)
      .map(
        (src) =>
          `{% image src="${src}"${imgOptsStr ? `, ${imgOptsStr}` : ""} %}`,
      )
      .join("\n");

    return `{% gallery${galleryAttrs ? ` ${galleryAttrs}` : ""} %}\n${images}\n{% endgallery %}`;
  },
  // Editor-card preview: approximates the `_gallery` partial output — the
  // layout `type` is emitted as its CSS class (fixedFluid → fixed-fluid)
  // alongside `gallery`, with `gap` as the shared layout var. `src`s stay
  // CMS storage paths; the preview's media pass resolves them.
  toPreview: function (data) {
    const typeRaw = data?.layoutOptions?.type;
    const type = typeRaw === "fixedFluid" ? "fixed-fluid" : typeRaw;
    const cls = [
      "gallery",
      type && type !== "layout-none" ? type : "",
      data?.utilities?.class,
    ]
      .filter(Boolean)
      .join(" ");
    const gap = data?.layoutOptions?.gap;
    const wrapTag = data?.imageOptions?.wrapper || "div";
    const imgs = (data?.images || [])
      .filter(Boolean)
      .map(
        (src) =>
          `<${wrapTag}><img src="${src}" alt="" loading="lazy"></${wrapTag}>`,
      )
      .join("\n");

    return `<div class="${cls}"${gap ? ` style="--gap: ${gap};"` : ""}>\n${imgs}\n</div>`;
  },
};

// Utilities field variant for `{% details %}`/`{% toggle %}` items —
// `tag` can't rename the element (always <details>) so the partial
// consumes it to wrap the content below the summary.
const detailsItemAttributesField = {
  ...utilitiesField,
  fields: utilitiesField.fields.map((f) =>
    f.name === "tag"
      ? {
          ...f,
          hint: "Wraps the item's content below the summary (`tag` kwarg).",
        }
      : f,
  ),
};

// Shared item parse for `{% details %}`/`{% toggle %}` children —
// attrs + inner content → `{ summary, content, open?, utilities? }`.
// A leading quoted literal is the positional summary form the partials
// also accept (`{% details "Title", … %}`). `extraNames` are additional
// flat kwargs copied onto the result (e.g. toggle's `accordionName`).
const parseDetailsItem = (m, extraNames = []) => {
  let attrsStr = m[1] || "";
  let positional;
  const pos = attrsStr.match(
    /^\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')\s*,?\s*/,
  );
  if (pos) {
    positional = fromQuotableString(pos[1].slice(1, -1));
    attrsStr = attrsStr.slice(pos[0].length);
  }
  const { extracted: item, remaining: itemRest } = extractAttributes(attrsStr, [
    "summary",
    "open",
    "class",
    "tag",
    ...extraNames,
  ]);
  const { class: itemFree, utilities: itemUtils } = splitClassTokens(
    item.class,
  );
  const itemStyles = {
    ...(itemUtils || {}),
    ...(itemFree ? { class: itemFree } : {}),
    ...(item.tag ? { tag: item.tag } : {}),
    ...(itemRest ? { attributes: itemRest } : {}),
  };
  return {
    summary: item.summary ? fromQuotableString(item.summary) : positional || "",
    content: m[2].trim(),
    ...(item.open === true || item.open === "true" ? { open: true } : {}),
    ...Object.fromEntries(
      extraNames.filter((n) => item[n]).map((n) => [n, item[n]]),
    ),
    ...(Object.keys(itemStyles).length ? { utilities: itemStyles } : {}),
  };
};

// Shared item serialize: `{ summary, open?, utilities? }` →
// `summary="…", open=true, <extra>, tag="…", class="…", <rest>` kwargs.
const buildDetailsItemAttrs = (item, extra = {}) => {
  const { summary, open, utilities: iu } = item || {};
  return [
    `summary="${toQuotableString(summary) || ""}"`,
    njkAttrsStringFromObj({
      ...(open ? { open: true } : {}),
      ...extra,
      ...(iu?.tag ? { tag: iu.tag } : {}),
      class: classListFromUtilities(iu) || undefined,
    }),
    iu?.attributes,
  ]
    .filter(Boolean)
    .join(", ");
};

export const accordion = {
  id: "accordion",
  label: "Accordion",
  icon: "list_arrow",
  trigger: "button",
  fields: [
    {
      name: "items",
      label: "Items",
      widget: "list",
      required: true,
      collapsed: true,
      summary: "{{summary | truncate(50)}}",
      default: [
        {
          summary: "",
          content: "",
        },
      ],
      fields: [
        {
          name: "summary",
          label: "Summary",
          widget: "string",
          required: true,
          i18n: true,
          hint: "The title of the accordion item (`<summary>` tag)",
        },
        {
          name: "content",
          label: "Content",
          widget: "richtext",
          required: true,
          i18n: true,
        },
        {
          name: "open",
          label: "Make open by default",
          widget: "boolean",
          default: false,
        },
        {
          ...detailsItemAttributesField,
          label: "Item Styles & Attributes",
        },
      ],
    },
    {
      name: "exclusive",
      label: "Exclusive Grouping",
      summary: "{{name}}",
      widget: "object",
      required: false,
      collapsed: true,
      i18n: true,
      fields: [
        {
          name: "name",
          label: "Group Name",
          widget: "string",
          required: true,
          pattern: [
            "^[a-zA-Z0-9_-]+$",
            "Group name must contain only letters, numbers, underscores, and hyphens",
          ],
        },
      ],
    },
    {
      ...utilitiesField,
      label: "Accordion Styles & Attributes",
    },
  ],
  pattern:
    /^{%\s*accordion\s*([^>]*?)\s*%}\s*([\S\s]*?)\s*{%\s*endaccordion\s*%}$/ms,
  fromBlock: function (match) {
    const { extracted, remaining } = extractAttributes(match[1], [
      "accordionName",
      "class",
      "tag",
    ]);
    const { class: freeClass, utilities } = splitClassTokens(extracted.class);
    const styles = {
      ...(utilities || {}),
      ...(freeClass ? { class: freeClass } : {}),
      ...(extracted.tag ? { tag: extracted.tag } : {}),
      ...(remaining ? { attributes: remaining } : {}),
    };

    const items = [
      ...(match[2] || "").matchAll(
        // Only an unquoted %} ends the opening tag; keep quoted values intact.
        /{%\s*details\b((?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|[^"'])*?)%}([\s\S]*?){%\s*enddetails\s*%}/g,
      ),
    ].map((m) => parseDetailsItem(m));

    return {
      ...(extracted.accordionName
        ? { exclusive: { name: extracted.accordionName } }
        : {}),
      ...(Object.keys(styles).length ? { utilities: styles } : {}),
      items,
    };
  },
  toBlock: function (data) {
    const { exclusive, utilities } = data || {};
    const accAttrs = [
      njkAttrsStringFromObj({
        ...(exclusive?.name ? { accordionName: exclusive.name } : {}),
        ...(utilities?.tag ? { tag: utilities.tag } : {}),
        class: classListFromUtilities(utilities) || undefined,
      }),
      utilities?.attributes,
    ]
      .filter(Boolean)
      .join(", ");

    const items = (data?.items || [])
      .filter((item) => item?.summary || item?.content)
      .map((item) => {
        // Same protection as `{% link %}`'s end-tag escape.
        const body = (item?.content || "").replaceAll(
          "{% enddetails %}",
          "{\\% enddetails %}",
        );
        return `{% details ${buildDetailsItemAttrs(item)} %}\n${body}\n{% enddetails %}`;
      })
      .join("\n");

    return `{% accordion${accAttrs ? " " + accAttrs : ""} %}\n${items}\n{% endaccordion %}`;
  },
  // Editor-card preview: literal <details> markup — `name`/`open` and the
  // item `tag` content-wrap land like `_details`/`_accordion` output.
  toPreview: function (data) {
    const name = data?.exclusive?.name;
    const cls = ["accordion", classListFromUtilities(data?.utilities)]
      .filter(Boolean)
      .join(" ");
    const items = (data?.items || [])
      .map((item) => {
        const iu = item?.utilities;
        const body = iu?.tag
          ? `<${iu.tag}>${item?.content || ""}</${iu.tag}>`
          : item?.content || "";
        return `<details${name ? ` name="${name}"` : ""}${item?.open ? " open" : ""}><summary>${item?.summary || ""}</summary>${body}</details>`;
      })
      .join("\n");
    return `<div class="${cls}">\n${items}\n</div>`;
  },
};

// `{% toggle %}` — the inline-droppable sibling of `{% details %}`:
// same fields, meant to sit inside list items (`- {% toggle %}`) where
// `_toggle`'s single-line emit produces <li><details>. `accordionName`
// is a flat string here (per-item opt-in to an exclusive group).
export const toggle = {
  id: "toggle",
  label: "Toggle",
  icon: "expand_circle_down",
  mode: "block",
  trigger: "button",
  summary: "{{summary | truncate(30)}}",
  fields: [
    {
      name: "summary",
      label: "Toggle Header",
      widget: "richtext",
      minimal: true,
      buttons: [
        "bold",
        "italic",
        "strikethrough",
        "code",
        "heading-one",
        "heading-two",
        "heading-three",
        "heading-four",
        "heading-five",
        "heading-six",
      ],
      editor_components: ["icon", "curlyAttrs"],
      required: true,
      i18n: true,
      hint: "The clickable title (`<summary>` tag)",
    },
    {
      name: "content",
      label: "Content",
      widget: "richtext",
      required: true,
      i18n: true,
    },
    {
      name: "open",
      label: "Open by default",
      widget: "boolean",
      default: false,
    },
    {
      name: "accordionName",
      label: "Exclusive Group Name",
      widget: "hidden",
      required: false,
      pattern: [
        "^[a-zA-Z0-9_-]+$",
        "Group name must contain only letters, numbers, underscores, and hyphens",
      ],
      hint: "Set → toggles sharing the name form an exclusive group (only one open at a time).",
    },
    detailsItemAttributesField,
  ],
  pattern: /{%\s*toggle\s*([^>]*?)\s*%}([\S\s]*?){%\s*endtoggle\s*%}/,
  onInsert: ({ selectedText }) => ({ summary: selectedText }),
  fromBlock: function (match) {
    return parseDetailsItem(match, ["accordionName"]);
  },
  toBlock: function (data) {
    const { accordionName, content } = data || {};
    // Same protection as `{% link %}`'s end-tag escape.
    const body = (content || "").replaceAll(
      "{% endtoggle %}",
      "{\\% endtoggle %}",
    );
    return `{% toggle ${buildDetailsItemAttrs(data, { accordionName })} %}\n${body}\n{% endtoggle %}`;
  },
  // Editor-card preview: literal <details> markup like `_toggle` emits.
  toPreview: function (data) {
    const iu = data?.utilities;
    const body = iu?.tag
      ? `<${iu.tag}>${data?.content || ""}</${iu.tag}>`
      : data?.content || "";
    return `<details${data?.accordionName ? ` name="${data.accordionName}"` : ""}${data?.open ? " open" : ""}><summary>${data?.summary || ""}</summary>${body}</details>`;
  },
};

export const embedShortcode = {
  id: "embedShortcode",
  label: "Embed",
  icon: "smart_button",
  trigger: "button",
  fields: [
    {
      name: "url",
      label: "Video URL",
      widget: "string",
      required: true,
      hint: "YouTube or Vimeo URL — rendered as a privacy-friendly facade (self-hosted poster, no third-party request until play is clicked).",
    },
    {
      name: "attributes",
      label: "Attributes",
      widget: "object",
      required: true,
      collapsed: true,
      i18n: true,
      fields: [
        {
          name: "title",
          label: "Title",
          widget: "string",
          required: false,
          hint: "Leave empty to use the provider's video title (fetched at build time).",
        },
        {
          name: "advanced",
          label: "Advanced Attributes",
          widget: "object",
          required: false,
          collapsed: true,
          i18n: true,
          fields: [
            commonAttributesField({ withTag: false }),
            {
              name: "id",
              label: "Id",
              widget: "string",
              required: false,
            },
            {
              name: "start",
              label: "Start (seconds)",
              widget: "number",
              value_type: "int",
              required: false,
              hint: "Seek to this time on play (the URL's own ?t= wins).",
            },
            {
              name: "params",
              label: "Player params",
              widget: "string",
              required: false,
              hint: "Extra iframe query params, e.g. 'loop=1'.",
            },
          ],
        },
      ],
    },
  ],
  pattern: /{% embed\s+(.*?)\s*%}/,
  fromBlock: function (match) {
    // {% embed url="https://youtu.be/…", class="…", title="…" %}
    const { extracted, remaining: attrs } = extractAttributes(match[1], [
      "url",
      "class",
      "id",
      "title",
      "start",
      "params",
    ]);
    const { url, class: className, id, title, start, params } = extracted;
    const { class: freeClass, utilities } = splitClassTokens(className);
    const styles = {
      ...(utilities || {}),
      ...(freeClass ? { class: freeClass } : {}),
      ...(attrs ? { attributes: attrs } : {}),
    };
    return {
      url,
      attributes: {
        ...(title && { title }),
        advanced: {
          ...(Object.keys(styles).length ? { utilities: styles } : {}),
          ...(id && { id }),
          ...(start && { start }),
          ...(params && { params }),
        },
      },
    };
  },
  toBlock: function (data) {
    const { url, attributes } = data;
    const { title, advanced } = attributes || {};
    const {
      class: className,
      utilities,
      id,
      start,
      params,
      attrs,
    } = advanced || {};
    const mergedClass = [className, classListFromUtilities(utilities)]
      .filter(Boolean)
      .join(" ");
    const rawAttrs = utilities?.attributes ?? attrs;

    const args = {
      url,
      ...(title && { title }),
      ...(mergedClass && { class: mergedClass }),
      ...(id && { id }),
      ...(start && { start }),
      ...(params && { params }),
    };
    const attrsStr = njkAttrsStringFromObj(args);

    return `{% embed ${attrsStr}${rawAttrs ? ", " + rawAttrs : ""} %}`;
  },
};

export const partial = {
  id: "partial",
  label: "Partial",
  icon: "extension",
  fields: [
    {
      name: "partialSlug",
      label: "Select Partial",
      widget: "relation",
      collection: "partials",
      required: true,
      value_field: "{{slug}}",
    },
    // {
    //   name: "data",
    //   label: "Data",
    //   widget: "keyvalue",
    //   required: false,
    // },
    // {
    //   name: "data",
    //   label: "Data",
    //   widget: "code",
    //   required: false,
    //   // TODO: default-language not working
    //   default_language: "json",
    //   output_code_only: true,
    //   allow_language_selection: false,
    // },
    {
      name: "templateEngineOverride",
      label: "Markup language override",
      // widget: "select",
      widget: "hidden",
      required: false,
      // default: "njk,md",
      options: [
        { value: "", label: "Default" },
        { value: "njk,md", label: "Markdown" },
        { value: "njk", label: "Nunjucks (HTML)" },
        { value: "webc", label: "WebC" },
      ],
    },
  ],
  // Match example: {% include "book-btn.md" %} or {% partial "book-btn.md" %}
  // pattern: /^{% (?:include|partial) "(.*?)\.md" %}$/ms,
  // pattern: /^{% (?:include|partial)\s+([^>]*?)\s*%}$/ms,
  pattern: /^{% (?:include|partial) "(.*?)\.md"(.*?)\s*%}$/ms,
  fromBlock: function (match) {
    return parsePartialSyntax(match);
  },
  toBlock: function (data) {
    return stringifyPartial(data, ".md", "partial");
  },
  // toPreview: function (data) {
  //   return `<PARTIAL>`;
  // },
};

export const htmlPartial = {
  id: "htmlPartial",
  label: "Partial (HTML)",
  icon: "code_blocks",
  fields: [
    {
      name: "partialSlug",
      label: "Select Partial",
      widget: "relation",
      collection: "htmlPartials",
      required: true,
      value_field: "{{slug}}",
    },
    // {
    //   name: "data",
    //   label: "Data",
    //   widget: "keyvalue",
    //   required: false,
    // },
    // {
    //   name: "data",
    //   label: "Data",
    //   widget: "code",
    //   required: false,
    //   // TODO: default-language not working
    //   default_language: "json",
    //   output_code_only: true,
    //   allow_language_selection: false,
    // },
    {
      name: "templateEngineOverride",
      label: "Markup language override",
      // widget: "select",
      widget: "hidden",
      required: false,
      // default: "njk,md",
      options: [
        { value: "", label: "Default" },
        { value: "njk,md", label: "Markdown" },
        { value: "njk", label: "Nunjucks (HTML)" },
        { value: "webc", label: "WebC" },
      ],
    },
  ],
  // Match example: {% include "book-btn.md" %} or {% partial "book-btn.md" %}
  // pattern: /^{% (?:include|partial) "(.*?)\.md" %}$/ms,
  pattern: /^{% (?:htmlPartial|partial) "(.*?)\.njk"(.*?)\s*%}$/ms,
  fromBlock: function (match) {
    return parsePartialSyntax(match);
  },
  toBlock: function (data) {
    return stringifyPartial(data, ".njk", "htmlPartial");
  },
  // toPreview: function (data) {
  //   return `<HTML PARTIAL>`;
  // },
};

export const wrapper = {
  id: "wrapper",
  label: "Wrapper",
  icon: "lunch_dining",
  fields: [
    {
      name: "content",
      label: "Content",
      widget: "richtext",
      required: false,
      // editor_components: ec("wrapper"),
    },
    commonAttributesField({
      name: "wrapperOptions",
      label: "Styles & Attributes",
    }),
  ],
  pattern:
    /^{%\s*wrapper\s*([^>]*?)\s*%}\s*([\S\s]*?)\s*{%\s*endwrapper\s*%}$/ms,
  fromBlock: function (match) {
    // console.log({ match });
    const propsRaw = match[1];
    // const inlineContent = match[2];
    const content = match[2];
    const wrapperTag = propsRaw.match(/tag="(.*?)"(,\s*)?/)?.[1];
    const wrapperAttrs = propsRaw.replace(/tag="(.*?)"(,\s*)?/g, "");

    // Convert from inline to multiline for editing
    // const multilineContent = inlineToMultiline(inlineContent);
    return {
      //content: multilineContent,
      content,
      wrapperOptions: {
        ...parseSectionWrapper(wrapperAttrs),
        ...(wrapperTag ? { tag: wrapperTag } : {}),
      },
    };
  },
  toBlock: function (data) {
    const { content } = data;
    // Convert from multiline to inline for storage
    // const inlineContent = multilineToInline(content);

    const tagAttrs = buildSectionWrapperString(data?.wrapperOptions);

    return `{% wrapper ${tagAttrs || 'tag="div"'} %}
${content}
{% endwrapper %}`;
  },
  //   toPreview: function (data) {
  //     const { content, tag, class: className } = data;
  //     return `<${tag || "div"} class="${className || ""}">

  // ${content}
  // </${tag || "div"}>`;
  //   },
};

/**
 * Parse a `{ .poko … }` curly-attribute string into `{ utilities, class,
 * id, attributes }`. Dotted tokens become class names (`.poko` itself is a
 * marker and is dropped — it is re-emitted by `curlyAttrsToBlock`), `#…`
 * becomes the id, and everything else is kept verbatim as raw attributes.
 */
const parseCurlyAttrs = (curlyString) => {
  const inner = (curlyString || "").replace(/^\{/, "").replace(/\}$/, "");
  // split on spaces, keeping quoted values (`a="b c"`) together
  const tokens = inner.match(/(?:[^\s"']|"[^"]*"|'[^']*')+/g) || [];
  const classes = [];
  const attributes = [];
  let id;
  for (const token of tokens) {
    if (token === ".poko") continue;
    if (token.startsWith(".") && token.length > 1) classes.push(token.slice(1));
    else if (token.startsWith("#") && token.length > 1 && id === undefined)
      id = token.slice(1);
    else attributes.push(token);
  }
  const { class: freeClass, utilities } = splitClassTokens(classes.join(" "));
  const styles = {
    ...(utilities || {}),
    ...(freeClass ? { class: freeClass } : {}),
    ...(attributes.length ? { attributes: attributes.join(" ") } : {}),
  };
  return {
    ...(Object.keys(styles).length ? { utilities: styles } : {}),
    ...(id ? { id } : {}),
  };
};

/**
 * Serialize back to `{.poko .cls-1 .cls-2 #id attr="v"}` — the
 * markdown-it-attrs form, with the `.poko` marker class first.
 */
const buildCurlyAttrs = (data) => {
  const classes = [
    ...new Set(
      `${classListFromUtilities(data?.utilities)} ${data?.class || ""}`
        .split(/\s+/)
        .filter(Boolean),
    ),
  ];
  const rawAttrs = data?.utilities?.attributes ?? data?.attributes;
  return `{${[
    ".poko",
    ...classes.map((c) => `.${c}`),
    ...(data?.id ? [`#${data.id}`] : []),
    ...(rawAttrs ? [rawAttrs] : []),
  ].join(" ")}}`;
};

export const curlyAttrs = {
  id: "curlyAttrs",
  label: "Attributes",
  icon: "data_object",
  trigger: "button",
  mode: "dialog",
  summary: "{{class}} {{id}}",
  fields: [
    commonAttributesField({ withTag: false }),
    {
      name: "id",
      label: "Id",
      widget: "string",
      required: false,
    },
  ],
  // Matching is the tricky bit — the emitted markup is consumed by
  // markdown-it-attrs at build time, which attaches `{.cls #id k=v}` to the
  // preceding inline element (no space: `*em*{.a}`) or, at end of block, to
  // the block itself (`paragraph {.a}`). So the component output is just a
  // `{…}` group that may appear anywhere in the text, with or without a
  // space before it — the pattern must not anchor or require whitespace.
  //
  // Options considered:
  //   a) Match ANY `{…}` group — too broad: would swallow literal braces in
  //      code samples, template snippets, or hand-written attrs the author
  //      never intended as this component.
  //   b) Match `{…}` only when it starts with `.`/`#` — still too broad:
  //      every genuine markdown-it-attrs usage in content becomes a
  //      component instance (arguably fine, but makes the marker moot and
  //      surprises authors editing plain `{.cls}` by hand).
  //   c) REQUIRE the `.poko` marker class first (chosen) — a tiny, memorable
  //      noop class authors can also type by hand; it keeps matching
  //      unambiguous and documents intent in the markup itself.
  //
  // `\s*` before `.poko` tolerates `{ .poko … }`; the lookahead `(?=[\s}])`
  // rejects `.pokofamily` and `.poko-extra` (unlike `\b`, which treats the
  // `-` after `o` as a boundary); the body accepts `}` only inside quotes so
  // `attr="a}b"` still matches — rare but cheap to support.
  pattern: /\{\s*\.poko(?=[\s}])(?:[^}"']|"[^"]*"|'[^']*')*\}/,
  fromBlock: function (match) {
    return parseCurlyAttrs(match[0]);
  },
  toBlock: function (data) {
    return buildCurlyAttrs(data);
  },
  toPreview: function (data) {
    const code = buildCurlyAttrs(data)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;");
    return `<code>${code}</code>`;
  },
};

// export const section = {
//   id: "section",
//   label: "Section",
//   icon: "brick",
//   fields: [
//     {
//       name: "type",
//       label: "Type",
//       widget: "object",
//       required: true,
//       collapsed: true,
//       hint: "Select a pre-defined section type or use one of your custom section layouts (selectable in 'Advanced' bellow)",
//       types: [
//         {
//           name: "grid-fluid",
//           label: "Fluid Grid: Fluid sized blocks wrap automatically",
//           widget: "object",
//           required: false,
//           fields: [
//             {
//               name: "columns",
//               label: "Columns",
//               widget: "number",
//               hint: "The number of columns on large screens [note: can be overwritten with a custom variable widthColumnMin defining a min column size in CSS units]",
//               required: false,
//             },
//             {
//               name: "gap",
//               label: "Gap",
//               widget: "string",
//               hint: "The gap between blocks (e.g. 1em [default], var(--step-2) [fluid type scale], 0 [no gap])",
//               required: false,
//             },
//             {
//               name: "class",
//               label: "Class Names",
//               widget: "string",
//               hint: "Additional class names to add to the section (e.g. 'my-class another-class')",
//               required: false,
//             },
//           ],
//         },
//         {
//           name: "switcher",
//           label: "Switcher: Switch from side by side to vertical display",
//           widget: "object",
//           required: false,
//           hint: "Switch between side by side and vertical display based on section width",
//           fields: [
//             {
//               name: "widthWrap",
//               label: "Width Wrap",
//               widget: "string",
//               hint: "Section width to switch from side by side to vertical display. (e.g. var(--width-prose) [default], 30rem, 800px, 0px [no wrap])",
//               required: false,
//             },
//             {
//               name: "gap",
//               label: "Gap",
//               widget: "string",
//               hint: "The gap between blocks (e.g. 1em [default], var(--step-2) [fluid type scale], 0 [no gap])",
//               required: false,
//             },
//             {
//               name: "class",
//               label: "Class Names",
//               widget: "string",
//               hint: "Additional class names to add to the section (e.g. 'my-class another-class')",
//               required: false,
//             },
//           ],
//         },
//         {
//           name: "fixed-fluid",
//           label: "Fixed-Fluid: 2 columns, fixed width on one side",
//           widget: "object",
//           required: false,
//           hint: "2 blocks side by side, fixed width on one side",
//           fields: [
//             {
//               name: "widthFixed",
//               label: "Fixed column width",
//               widget: "string",
//               hint: "The width of the fixed sized column (e.g. 'calc(var(--width-prose) / 2.5)' [default], 20rem, 300px, ...)",
//               required: false,
//             },
//             {
//               name: "widthFluidMin",
//               label: "Fluid column min width",
//               widget: "string",
//               hint: "The minimum width of the fluid column (e.g. '50%' [default], 20rem, 300px, ...)",
//               required: false,
//             },
//             {
//               name: "fixedRight",
//               label: "Fixed column on the right",
//               widget: "boolean",
//               hint: "Place the fixed column on the right instead of left (default: false)",
//               required: false,
//             },
//             {
//               name: "gap",
//               label: "Gap",
//               widget: "string",
//               hint: "The gap between blocks (e.g. 1em [default], var(--step-2) [fluid type scale], 0 [no gap])",
//               required: false,
//             },
//             {
//               name: "class",
//               label: "Class Names",
//               widget: "string",
//               hint: "Additional class names to add to the section (e.g. 'my-class another-class')",
//               required: false,
//             },
//           ],
//         },
//         {
//           name: "cover",
//           label: "Cover: Fixed height section with optional padding",
//           widget: "object",
//           required: false,
//           fields: [
//             {
//               name: "minHeight",
//               label: "Min Height",
//               widget: "string",
//               hint: "The minimum height of the cover (e.g. 100svh [default], 30rem, 800px)",
//               required: false,
//             },
//             {
//               name: "noPadding",
//               label: "Remove Default Padding",
//               widget: "boolean",
//               required: false,
//             },
//             {
//               name: "gap",
//               label: "Gap",
//               widget: "string",
//               hint: "The gap between blocks (e.g. 1em [default], var(--step-2) [fluid type scale], 0 [no gap])",
//               required: false,
//             },
//             {
//               name: "class",
//               label: "Class Names",
//               widget: "string",
//               hint: "Additional class names to add to the section (e.g. 'my-class another-class')",
//               required: false,
//             },
//           ],
//         },
//         {
//           name: "custom",
//           label: "Custom: Use your own Section Layout",
//           widget: "object",
//           required: false,
//           fields: [],
//         },
//       ],
//     },
//     {
//       name: "blocks",
//       label: "Blocks",
//       widget: "list",
//       required: false,
//       i18n: true,
//       collapsed: true,
//       allow_reorder: true,
//       types: [
//         {
//           name: "image",
//           label: "Image",
//           widget: "object",
//           required: false,
//           summary: "{{src}}",
//           fields: imageFields,
//         },
//         {
//           name: "markdown",
//           label: "Markdown",
//           widget: "object",
//           required: false,
//           summary: "{{value | truncate(50)}}",
//           fields: [
//             {
//               name: "value",
//               widget: "richtext",
//               required: false,
//             },
//           ],
//         },
//       ],
//     },
//     {
//       name: "advanced",
//       label: "Advanced",
//       widget: "object",
//       required: false,
//       fields: [
//         {
//           name: "sectionSlug",
//           label: "Overwrite Section Layout",
//           widget: "relation",
//           collection: "sectionLayouts",
//           required: false,
//         },
//         {
//           name: "vars",
//           label: "Custom Variables",
//           widget: "keyvalue",
//           required: false,
//         },
//       ],
//     },
//   ],
//   pattern: /^{% section\s+(.*?)\s*%}$/ms,
//   fromBlock: function (match) {
//     // Parse the arguments from the captured string
//     const argumentsString = match[1];
//     // Currently in this form:
//     // {% section type="grid", vars={}, blocks=[], advanced={ sectionSlug="", vars={}} %}

//     const typeMatch = argumentsString.match(/type="(.*?)"/);
//     const varsString = extractProperty(argumentsString, "vars") || "{}";
//     const blocksString = extractProperty(argumentsString, "blocks") || "[]";
//     const advancedString = extractProperty(argumentsString, "advanced") || "{}";

//     const type = typeMatch?.[1] || "";

//     const vars = JSON.parse(varsString) || {};
//     const blocks = JSON.parse(blocksString) || [];
//     const advanced = JSON.parse(advancedString) || {};

//     return {
//       type: {
//         type,
//         ...vars,
//       },
//       blocks,
//       advanced,
//     };
//   },
//   toBlock: function (data) {
//     const { type: typeField, blocks, advanced } = data;
//     const { type, ...vars } = typeField || {};

//     const varsString = JSON.stringify(vars);
//     const blocksString = JSON.stringify(blocks);
//     const advancedString = JSON.stringify(advanced);

//     return `{% section type="${type}", vars=${varsString}, blocks=${blocksString}, advanced=${advancedString} %}`;
//   },
//   toPreview: function (data) {
//     return `TEST`;
//   },
// };

// export const links = {
//   id: "links",
//   label: "Links",
//   icon: "link",
//   fields: [
//     {
//       name: "linksData",
//       label: "Links References",
//       label_singular: "Link Reference",
//       widget: "list",
//       required: true,
//       collapsed: true,
//       hint: "",
//       types: [
//         {
//           name: "external",
//           label: "External link",
//           widget: "object",
//           required: false,
//           collapsed: true,
//           summary: "{{href}}",
//           fields: [
//             {
//               name: "href",
//               label: "URL",
//               widget: "string",
//               required: true,
//             },
//             {
//               name: "text",
//               label: "Text",
//               widget: "string",
//               required: false,
//               hint: "Display Text. Optional: Shows the URL if not defined",
//             },
//             {
//               name: "target",
//               label: "Target",
//               widget: "select",
//               required: false,
//               options: [
//                 { value: "_blank", label: "_blank" },
//                 { value: "_self", label: "_self" },
//                 { value: "_parent", label: "_parent" },
//                 { value: "_top", label: "_top" },
//               ],
//             },
//             {
//               name: "rel",
//               label: "Rel",
//               widget: "select",
//               required: false,
//               multiple: true,
//               default: ["noopener"],
//               options: [
//                 { value: "noopener", label: "noopener" },
//                 { value: "noreferrer", label: "noreferrer" },
//                 { value: "nofollow", label: "nofollow" },
//                 { value: "alternate", label: "alternate" },
//               ],
//             },
//           ],
//         },
//         {
//           name: "collections",
//           label: "Collections",
//           widget: "object",
//           required: false,
//           collapsed: false,
//           summary: "{{collectionNames}}",
//           fields: [
//             {
//               name: "collectionNames",
//               label: "Select whole collections",
//               widget: "select",
//               required: true,
//               multiple: true,
//               options: [
//                 { value: "all", label: "All Collections" },
//                 { value: "pages", label: "Pages" },
//                 ...(activeCollections || []).map((collection) => ({
//                   value: collection.name,
//                   label: collection.label || collection.name,
//                 })),
//               ],
//             },
//           ],
//         },
//         {
//           name: "tags",
//           label: "Tags",
//           widget: "object",
//           required: false,
//           collapsed: false,
//           summary: "{{collectionNames}}",
//           fields: [
//             {
//               name: "collectionNames",
//               label: "Select Tags",
//               widget: "relation",
//               collection: "dataFiles",
//               file: "translatedData",
//               value_field: "tagsList.*.slug",
//               // display_fields: ["tagsList.*.name"],
//               required: true,
//               multiple: true,
//             },
//           ],
//         },
//         {
//           name: "pages",
//           label: "Pages",
//           widget: "object",
//           required: false,
//           collapsed: false,
//           summary: "{{slugs}}",
//           fields: [
//             {
//               name: "slugs",
//               label: "Select pages",
//               widget: "relation",
//               collection: "pages",
//               required: true,
//               multiple: true,
//             },
//           ],
//         },
//         {
//           name: "articles",
//           label: "Articles",
//           widget: "object",
//           required: false,
//           collapsed: false,
//           summary: "{{slugs}}",
//           fields: [
//             {
//               name: "slugs",
//               label: "Select articles",
//               widget: "relation",
//               collection: "articles",
//               required: true,
//               multiple: true,
//             },
//           ],
//         },
//         {
//           name: "articles",
//           label: "Articles",
//           widget: "object",
//           required: false,
//           collapsed: false,
//           summary: "{{slugs}}",
//           fields: [
//             {
//               name: "slugs",
//               label: "Select articles",
//               widget: "relation",
//               collection: "articles",
//               required: true,
//               multiple: true,
//             },
//           ],
//         },
//       ],
//     },
//     {
//       name: "itemLayout",
//       label: "Item Layout",
//       widget: "object",
//       required: false,
//       collapsed: true,
//       types: [
//         {
//           name: "markdown",
//           label: "Markdown",
//           widget: "object",
//           required: false,
//           summary: "{{value | truncate(50)}}",
//           fields: [
//             {
//               name: "value",
//               widget: "richtext",
//               required: false,
//             },
//           ],
//         },
//         {
//           name: "partial",
//           label: "Partial",
//           widget: "object",
//           summary: "{{slug}}",
//           fields: [
//             {
//               name: "slug",
//               label: "Partial Slug",
//               widget: "relation",
//               collection: "partials",
//               required: false,
//               value_field: "{{slug}}",
//             },
//           ],
//         },
//       ],
//     },
//     {
//       name: "wrapperLayout",
//       label: "Wrapper Layout",
//       widget: "object",
//       required: false,
//       collapsed: true,
//       hint: "Warning: If using a Wrapper Layout AND an Item Layout, you will have to use your Item Layout manually in the Wrapper.",
//       types: [
//         {
//           name: "markdown",
//           label: "Markdown",
//           widget: "object",
//           required: false,
//           summary: "{{value | truncate(50)}}",
//           fields: [
//             {
//               name: "value",
//               widget: "richtext",
//               required: false,
//               default:
//                 "<ul>{% for link in links %}<li>{{link.html | safe}}</li>{% endfor %}<ul>",
//             },
//           ],
//         },
//         {
//           name: "partial",
//           label: "Partial",
//           widget: "object",
//           summary: "{{slug}}",
//           fields: [
//             {
//               name: "slug",
//               label: "Partial Slug",
//               widget: "relation",
//               collection: "partials",
//               required: false,
//               value_field: "{{slug}}",
//             },
//           ],
//         },
//       ],
//     },
//   ],
//   pattern: /^{% links\s+(.*?)\s*%}$/ms,
//   // pattern: /{% links\s+(.*?)\s*%}/,
//   fromBlock: function (match) {
//     // Parse the arguments from the captured string
//     const argumentsString = match[1];
//     // Currently in this form:
//     // {% links linksData=[{"type":"pages","slugs":["test","index"]}] %}

//     const linksDataString =
//       extractProperty(argumentsString, "linksData") || "[]";
//     const itemLayoutString =
//       extractProperty(argumentsString, "itemLayout") || "{}";
//     const wrapperLayoutString =
//       extractProperty(argumentsString, "wrapperLayout") || "{}";
//     const linksData = JSON.parse(linksDataString) || [];
//     const itemLayout = JSON.parse(itemLayoutString) || {};
//     const wrapperLayout = JSON.parse(wrapperLayoutString) || {};

//     console.log("From Block", { wrapperLayout });

//     return {
//       linksData,
//       itemLayout,
//       wrapperLayout,
//     };
//   },
//   toBlock: function (data) {
//     const { linksData, itemLayout, wrapperLayout } = data;
//     console.log("To Block", { wrapperLayout });
//     const linksDataString = JSON.stringify(linksData);
//     const itemLayoutString = JSON.stringify(itemLayout);
//     const wrapperLayoutString = JSON.stringify(wrapperLayout);

//     return [
//       `{% links linksData=${linksDataString}`,
//       itemLayoutString ? `, itemLayout=${itemLayoutString}` : "",
//       wrapperLayoutString ? `, wrapperLayout=${wrapperLayoutString}` : "",
//       ` %}`,
//     ].join("");
//   },
//   toPreview: function (data) {
//     return `TEST`;
//   },
// };

export const sectionFlow = {
  id: "sectionFlow",
  label: "Section > Flow",
  icon: "flex_direction",
  fields: [
    sectionHeaderField("sectionFlow"),
    {
      name: "items",
      label: "Flow Items",
      widget: "list",
      required: true,
      default: [{ content: "" }, { content: "" }],
      summary: "{{item | truncate(50)}}",
      fields: [
        {
          name: "content",
          label: "Flow Item Content",
          widget: "richtext",
          required: false,
          // editor_components: ec("sectionFlow"),
        },
        {
          ...utilitiesField,
          label: "Item Styles & Attributes",
        },
      ],
    },
    {
      name: "layoutOptions",
      label: "Layout Options",
      hint: "Manually select a layout and related options",
      widget: "object",
      required: false,
      collapsed: true,
      i18n: true,
      types: [layoutTypeFlow, layoutTypeNone],
    },
    {
      ...utilitiesField,
      label: "Group Styles & Attributes",
    },
    sectionFooterField("sectionFlow"),
    sectionWrapperField,
  ],
  pattern:
    /^{%\s*sectionFlow\s*([^>]*?)\s*%}\s*([\S\s]*?)\s*{%\s*endsectionFlow\s*%}$/gm,
  fromBlock: function (match) {
    const sectionAttributes = match[1];
    const sectionInner = match[2];

    const { header, footer } = parseSectionHeaderFooter(sectionInner);
    const flow = parseFlowBody(extractWithNunjucksTag(sectionInner, "flow"));

    return {
      header,
      footer,
      items: flow?.items || [],
      layoutOptions: flow?.layoutOptions || {},
      utilities: flow?.utilities,
      sectionWrapper: parseSectionWrapper(sectionAttributes),
    };
  },
  toBlock: function (data) {
    const { headerContent, footerContent } = buildSectionHeaderFooterMarkup({
      header: data?.header,
      footer: data?.footer,
    });

    const flowContent = buildFlowBody({
      class: data?.class,
      utilities: data?.utilities,
      layoutOptions: data?.layoutOptions,
      items: data?.items,
    });

    const sectionAttrsStr = buildSectionWrapperString(data?.sectionWrapper);

    return `{% sectionFlow ${sectionAttrsStr} %}
${headerContent}
${flowContent}
${footerContent}
{% endsectionFlow %}`;
  },
  // toPreview: (data) =>
  //   asyncPreview(
  //     getRenderer().renderSection({ type: "sectionFlow", ...(data || {}) }),
  //   ),
};

export const sectionGrid = {
  id: "sectionGrid",
  label: "Section > Grid",
  // icon: "flex_wrap",
  icon: "grid_view",
  fields: [
    sectionHeaderField("sectionGrid"),
    {
      name: "items",
      label: "Grid Items",
      widget: "list",
      required: true,
      default: [{ content: "" }, { content: "" }, { content: "" }],
      summary: "{{item | truncate(50)}}",
      // collapsed: true,
      fields: [
        {
          name: "content",
          label: "Grid Item Content",
          widget: "richtext",
          required: false,
          // editor_components: ec("sectionGrid"),
        },
        {
          ...utilitiesField,
          label: "Item Styles & Attributes",
        },
      ],
    },
    {
      name: "layoutOptions",
      label: "Layout Options",
      hint: "Manually select a layout and related options",
      comment:
        "Elements in a 'Fluid Grid' will wrap automatically one by one when there is not enough space while the 'Switcher' layout switches between horizontal and vertical layout at once at a specified width.",
      widget: "object",
      required: false,
      collapsed: true,
      i18n: true,
      types: [
        layoutTypeSwitcher,
        layoutTypeGridFluid,
        layoutTypeCluster,
        layoutTypeFauxMasonry,
        layoutTypeNone,
      ],
    },
    {
      ...utilitiesField,
      label: "Group Styles & Attributes",
    },
    sectionFooterField("sectionGrid"),
    sectionWrapperField,
    // {
    //   name: "itemsAttributes",
    //   label: "Items Raw Attributes",
    //   widget: "string",
    //   required: false,
    // },
  ],
  // Suggested mod by Claude because...
  // The ^ and $ anchors combined with the m (multiline) flag cause problems when there are multiple sectionGrid components - the pattern can match incorrectly across component boundaries.
  // pattern:
  //   /{%\s*sectionGrid\s*([^%]*?)\s*%}([\s\S]*?){%\s*endsectionGrid\s*%}/g,
  pattern:
    /^{%\s*sectionGrid\s*([^>]*?)\s*%}\s*([\S\s]*?)\s*{%\s*endsectionGrid\s*%}$/gm,
  fromBlock: function (match) {
    const sectionAttributes = match[1];
    const sectionInner = match[2];

    const { header, footer } = parseSectionHeaderFooter(sectionInner);
    const grid = parseGridBody(extractWithNunjucksTag(sectionInner, "grid"));

    return {
      header,
      footer,
      items: grid?.items || [],
      layoutOptions: grid?.layoutOptions || {},
      utilities: grid?.utilities,
      sectionWrapper: parseSectionWrapper(sectionAttributes),
    };
  },
  toBlock: function (data) {
    const { headerContent, footerContent } = buildSectionHeaderFooterMarkup({
      header: data?.header,
      footer: data?.footer,
    });

    const gridContent = buildGridBody({
      class: data?.class,
      utilities: data?.utilities,
      layoutOptions: data?.layoutOptions,
      items: data?.items,
    });

    const sectionAttrsStr = buildSectionWrapperString(data?.sectionWrapper);

    return `{% sectionGrid ${sectionAttrsStr} %}
${headerContent}
${gridContent}
${footerContent}
{% endsectionGrid %}`;
  },
  // toPreview: (data) =>
  //   asyncPreview(
  //     getRenderer().renderSection({ type: "sectionGrid", ...(data || {}) }),
  //   ),
};

export const sectionTwoColumns = {
  id: "sectionTwoColumns",
  label: "Section > Two Columns",
  icon: "view_column_2",
  icon: "vertical_split",
  fields: [
    sectionHeaderField("sectionTwoColumns"),
    {
      name: "itemLeft",
      label: "Column Left",
      widget: "object",
      required: true,
      i18n: true,
      summary: "{{content | truncate(50)}}",
      // collapsed: true,
      fields: [
        {
          name: "content",
          label: "Column Left Content",
          widget: "richtext",
          required: false,
          // editor_components: ec("sectionTwoColumns"),
        },
        {
          ...utilitiesField,
          label: "Item Styles & Attributes",
        },
      ],
    },
    {
      name: "itemRight",
      label: "Column Right",
      widget: "object",
      required: true,
      i18n: true,
      summary: "{{content | truncate(50)}}",
      // collapsed: true,
      fields: [
        {
          name: "content",
          label: "Column Right Content",
          widget: "richtext",
          required: false,
          // editor_components: ec("sectionTwoColumns"),
        },
        {
          ...utilitiesField,
          label: "Item Styles & Attributes",
        },
      ],
    },
    {
      name: "layoutOptions",
      label: "Layout Options",
      hint: "Manually select a layout and related options",
      widget: "object",
      required: false,
      collapsed: true,
      i18n: true,
      types: [layoutTypeSwitcher, layoutTypeFixedFluid, layoutTypeNone],
    },
    {
      ...utilitiesField,
      label: "Group Styles & Attributes",
    },
    sectionFooterField("sectionTwoColumns"),
    sectionWrapperField,
  ],
  pattern:
    /^{%\s*sectionTwoColumns\s*([^>]*?)\s*%}\s*([\S\s]*?)\s*{%\s*endsectionTwoColumns\s*%}$/gm,
  fromBlock: function (match) {
    const sectionAttributes = match[1];
    const sectionInner = match[2];

    const { header, footer } = parseSectionHeaderFooter(sectionInner);
    const twoColumns = parseTwoColumnsBody(
      extractWithNunjucksTag(sectionInner, "twoColumns"),
    );

    return {
      header,
      footer,
      itemLeft: twoColumns?.itemLeft,
      itemRight: twoColumns?.itemRight,
      layoutOptions: twoColumns?.layoutOptions || {},
      utilities: twoColumns?.utilities,
      sectionWrapper: parseSectionWrapper(sectionAttributes),
    };
  },
  toBlock: function (data) {
    const { headerContent, footerContent } = buildSectionHeaderFooterMarkup({
      header: data?.header,
      footer: data?.footer,
    });

    const twoColumnsContent = buildTwoColumnsBody({
      class: data?.class,
      utilities: data?.utilities,
      layoutOptions: data?.layoutOptions,
      itemLeft: data?.itemLeft,
      itemRight: data?.itemRight,
    });

    const sectionAttrsStr = buildSectionWrapperString(data?.sectionWrapper);

    return `{% sectionTwoColumns ${sectionAttrsStr} %}
${headerContent}
${twoColumnsContent}
${footerContent}
{% endsectionTwoColumns %}`;
  },
  // toPreview: (data) =>
  //   asyncPreview(
  //     getRenderer().renderSection({
  //       type: "sectionTwoColumns",
  //       ...(data || {}),
  //     }),
  //   ),
};

export const sectionReel = {
  id: "sectionReel",
  label: "Section > Reel",
  // icon: "view_week",
  icon: "flex_no_wrap",
  fields: [
    sectionHeaderField("sectionReel"),
    {
      name: "items",
      label: "Reel Items",
      widget: "list",
      required: true,
      default: [{ content: "" }, { content: "" }],
      summary: "{{item | truncate(50)}}",
      fields: [
        {
          name: "content",
          label: "Reel Item Content",
          widget: "richtext",
          required: false,
          // editor_components: ec("sectionReel"),
        },
        {
          ...utilitiesField,
          label: "Item Styles & Attributes",
        },
      ],
    },
    {
      name: "layoutOptions",
      label: "Layout Options",
      hint: "Manually select a layout and related options",
      widget: "object",
      required: false,
      collapsed: true,
      i18n: true,
      types: [layoutTypeReel, layoutTypeNone],
    },
    {
      ...utilitiesField,
      label: "Group Styles & Attributes",
    },
    sectionFooterField("sectionReel"),
    sectionWrapperField,
  ],
  pattern:
    /^{%\s*sectionReel\s*([^>]*?)\s*%}\s*([\S\s]*?)\s*{%\s*endsectionReel\s*%}$/gm,
  fromBlock: function (match) {
    const sectionAttributes = match[1];
    const sectionInner = match[2];

    const { header, footer } = parseSectionHeaderFooter(sectionInner);
    const reel = parseReelBody(extractWithNunjucksTag(sectionInner, "reel"));

    return {
      header,
      footer,
      items: reel?.items || [],
      layoutOptions: reel?.layoutOptions || {},
      utilities: reel?.utilities,
      sectionWrapper: parseSectionWrapper(sectionAttributes),
    };
  },
  toBlock: function (data) {
    const { headerContent, footerContent } = buildSectionHeaderFooterMarkup({
      header: data?.header,
      footer: data?.footer,
    });

    const reelContent = buildReelBody({
      class: data?.class,
      utilities: data?.utilities,
      layoutOptions: data?.layoutOptions,
      items: data?.items,
    });

    const sectionAttrsStr = buildSectionWrapperString(data?.sectionWrapper);

    return `{% sectionReel ${sectionAttrsStr} %}
${headerContent}
${reelContent}
${footerContent}
{% endsectionReel %}`;
  },
  // toPreview: (data) =>
  //   asyncPreview(
  //     getRenderer().renderSection({ type: "sectionReel", ...(data || {}) }),
  //   ),
};

// Mirror of `keepVisibleField` in `./section-primitives.js` — keep both in sync.
// Optional object: when absent, an empty filtered collection removes the whole
// section (header/footer included) from the output. The hidden `enabled`
// subfield exists only so that an added-but-messageless object is not stripped
// on save by `omit_empty_optional_fields`.
const keepVisibleField = {
  name: "keepVisible",
  label: "Keep section visible when empty",
  widget: "object",
  required: false,
  i18n: true,
  collapsed: true,
  fields: [
    {
      name: "enabled",
      label: "Enabled",
      widget: "hidden",
      default: true,
    },
    {
      name: "fallbackMessage",
      label: "Fallback message",
      hint: "Displayed in place of the items when the filtered collection is empty. Leave empty to keep the section visible without any message.",
      widget: "richtext",
      required: false,
      i18n: true,
    },
  ],
};

export const sectionCollection = {
  id: "sectionCollection",
  label: "Section > Collection List",
  icon: "bookmark_stacks",
  fields: [
    sectionHeaderField("sectionCollection"),
    {
      name: "collection",
      label: "Select a collection to display",
      widget: "select",
      required: true,
      multiple: false,
      dropdown_threshold: 12,
      default: "all",
      options: [
        { value: "all", label: "All Collections" },
        { value: "pages", label: "Pages" },
        ...activeCollections.map((collection) => ({
          value: collection.name,
          label: collection.label || collection.name,
        })),
      ],
    },
    {
      name: "sortAndFilterOptions",
      label: "Sort & Filter Options",
      label_singular: "Sort & Filter Option",
      widget: "object",
      required: false,
      i18n: true,
      fields: [
        {
          name: "sortCriterias",
          label: "Sort Criterias",
          label_singular: "Sort Criteria",
          hint: "Sorting rules to apply on the Collection",
          widget: "list",
          required: false,
          collapsed: true,
          summary: "{{direction}}",
          typeKey: "by",
          types: [
            {
              name: "date",
              label: "Sort by Date",
              fields: [
                {
                  name: "direction",
                  label: "Sort Direction",
                  widget: "select",
                  collapsed: true,
                  default: "desc",
                  options: [
                    { value: "asc", label: "Ascending" },
                    { value: "desc", label: "Descending" },
                  ],
                },
              ],
            },
            {
              name: "title",
              label: "Sort by Title",
              collapsed: true,
              fields: [
                {
                  name: "direction",
                  label: "Sort Direction",
                  widget: "select",
                  default: "asc",
                  options: [
                    { value: "asc", label: "Ascending" },
                    { value: "desc", label: "Descending" },
                  ],
                },
              ],
            },
            {
              name: "random",
              label: "Randomize",
              collapsed: true,
              fields: [],
            },
            // {
            //   name: "direction",
            //   label: "Sort Direction",
            //   widget: "select",
            //   required: false,
            //   multiple: false,
            //   default: "desc",
            //   options: [
            //     { value: "asc", label: "Ascending " },
            //     { value: "desc", label: "Descending" },
            //   ],
            // },
            // {
            //   name: "by",
            //   label: "Sort By",
            //   widget: "select",
            //   required: false,
            //   multiple: false,
            //   default: "date",
            //   options: [
            //     { value: "date", label: "Date" },
            //     // { value: "data.title", label: "Title" },
            //     { value: "title", label: "Title" },
            //   ],
            // },
          ],
        },
        {
          name: "filters",
          label: "Filters",
          label_singular: "Filter",
          hint: "Filtering rules to apply on the Collection",
          widget: "list",
          required: false,
          collapsed: true,
          summary: "{{value}}",
          typeKey: "by",
          types: [
            {
              name: "tag",
              label: "Filter by Tag",
              summary: "{{value}}", // TODO: understand why this is not working
              fields: [
                {
                  name: "value",
                  label: "Tag Name",
                  hint: "Tags must first exist in [Data Files > Translated Data](/admin/#/collections/dataFiles/entries/translatedData)",
                  widget: "relation",
                  collection: "dataFiles",
                  file: "translatedData",
                  value_field: "tagsList.*.slug",
                  display_fields: ["tagsList.*.label"],
                  required: true,
                  multiple: true,
                },
              ],
            },
            {
              name: "name",
              label: "Filter by Name",
              fields: [
                {
                  name: "value",
                  label: "Name matches",
                  hint: "Case-insensitive, partial match. Provide one or more values; an item matches if any value is found in its name.",
                  widget: "list",
                  allow_add: true,
                  required: true,
                  field: {
                    name: "value",
                    label: "Value",
                    widget: "string",
                  },
                },
              ],
            },
            {
              name: "first",
              label: "First",
              fields: [
                {
                  name: "value",
                  label: "Count",
                  hint: "Only display the first x items",
                  widget: "number",
                  required: true,
                  default: 3,
                },
              ],
            },
            {
              name: "last",
              label: "Last",
              fields: [
                {
                  name: "value",
                  label: "Count",
                  hint: "Only display the last x items",
                  widget: "number",
                  required: true,
                  default: 3,
                },
              ],
            },
          ],
        },
        {
          name: "exclusions",
          label: "Exclusions",
          label_singular: "Exclusion",
          widget: "boolean",
          required: false,
          default: false,
          hint: "When enabled, the defined filters will exclude items instead of including them. For example, if you set a Tag filter with 'example' value and enable Exclusions, items with 'example' tag will not be displayed in the section.",
        },
        keepVisibleField,
      ],
    },
    {
      name: "layoutOptions",
      label: "Layout Options",
      hint: "Manually select a layout and related options",
      widget: "object",
      required: false,
      collapsed: true,
      i18n: true,
      types: [
        layoutTypeSwitcher,
        layoutTypeGridFluid,
        layoutTypeCluster,
        layoutTypeFauxMasonry,
        layoutTypeFlow,
        layoutTypeReel,
        layoutTypeNone,
      ],
    },
    {
      ...utilitiesField,
      label: "Group Styles & Attributes",
    },
    {
      name: "itemPartial",
      label: "Item Partial",
      hint: "Select a custom partial to be used to display items",
      widget: "relation",
      collection: "htmlPartials",
      required: false,
      value_field: "{{slug}}",
    },
    {
      name: "itemTemplate",
      label: "Item Template (raw)",
      widget: "hidden",
      // widget: "richtext",
      // editor_components: ec("sectionCollection"),
      required: false,
      i18n: true,
    },
    sectionFooterField("sectionCollection"),
    sectionWrapperField,
  ],
  pattern:
    /^{%\s*sectionCollection\s*([^>]*?)\s*%}\s*([\S\s]*?)\s*{%\s*endsectionCollection\s*%}$/gm,
  fromBlock: function (match) {
    const sectionAttributes = match[1];
    const sectionInner = match[2];

    const { header, footer } = parseSectionHeaderFooter(sectionInner);

    const collection = extractWithNunjucksTag(sectionInner, "collection");
    const parsed = parseCollectionBody({
      attributes: collection?.attributes,
      content: collection?.content,
    });

    return {
      header,
      footer,
      collection: parsed?.collection,
      sortAndFilterOptions: parsed?.sortAndFilterOptions,
      layoutOptions: parsed?.layoutOptions,
      utilities: parsed?.utilities,
      itemPartial: parsed?.itemPartial,
      itemTemplate: parsed?.itemTemplate,
      sectionWrapper: parseSectionWrapper(sectionAttributes),
    };
  },
  toBlock: function (data) {
    const { headerContent, footerContent } = buildSectionHeaderFooterMarkup({
      header: data?.header,
      footer: data?.footer,
    });

    const collectionContent = buildCollectionBody({
      collection: data?.collection,
      sortAndFilterOptions: data?.sortAndFilterOptions,
      class: data?.class,
      utilities: data?.utilities,
      itemPartial: data?.itemPartial,
      itemTemplate: data?.itemTemplate,
      layoutOptions: data?.layoutOptions,
      attributes: data?.attributes,
    });

    const sectionAttrsStr = buildSectionWrapperString(data?.sectionWrapper);

    return `{% sectionCollection ${sectionAttrsStr} %}
${headerContent}
${collectionContent}
${footerContent}
{% endsectionCollection %}`;
  },
  // toPreview: (data) =>
  //   asyncPreview(
  //     getRenderer().renderSection({
  //       type: "sectionCollection",
  //       ...(data || {}),
  //     }),
  //   ),
};

export const sectionBuilder = {
  id: "sectionBuilder",
  label: "Section > Builder",
  icon: "brick",
  fields: [
    sectionHeaderField("sectionBuilder"),
    {
      name: "areas",
      label: "Areas",
      label_singular: "Area",
      widget: "list",
      required: false,
      collapsed: false,
      hint: "Select a pre-defined section type or use one of your custom section layouts (selectable in 'Advanced' bellow)",
      types: [
        {
          name: "areaRaw",
          label: "Raw content",
          fields: [
            {
              name: "content",
              label: "Content",
              widget: "richtext",
            },
            {
              ...utilitiesField,
              label: "Area Styles & Attributes",
            },
          ],
        },
        {
          name: "twoColumns",
          label: "Two Columns",
          fields: [
            {
              name: "itemLeft",
              label: "Column Left",
              widget: "object",
              required: true,
              i18n: true,
              summary: "{{content | truncate(50)}}",
              // collapsed: true,
              fields: [
                {
                  name: "content",
                  label: "Column Left Content",
                  widget: "richtext",
                  required: false,
                  editor_components: ec("sectionBuilder"),
                },
                {
                  ...utilitiesField,
                  label: "Column Styles & Attributes",
                },
              ],
            },
            {
              name: "itemRight",
              label: "Column Right",
              widget: "object",
              required: true,
              i18n: true,
              summary: "{{content | truncate(50)}}",
              // collapsed: true,
              fields: [
                {
                  name: "content",
                  label: "Column Right Content",
                  widget: "richtext",
                  required: false,
                  editor_components: ec("sectionBuilder"),
                },
                {
                  ...utilitiesField,
                  label: "Column Styles & Attributes",
                },
              ],
            },
            {
              ...utilitiesField,
              label: "Group Styles & Attributes",
            },
            {
              name: "layoutOptions",
              label: "Layout Options",
              hint: "Manually select a layout and related options",
              widget: "object",
              required: false,
              collapsed: true,
              i18n: true,
              types: [layoutTypeSwitcher, layoutTypeFixedFluid, layoutTypeNone],
            },
          ],
        },
        {
          name: "grid",
          label: "Grid",
          fields: [
            {
              name: "items",
              label: "Grid Items",
              label_singular: "Grid Item",
              widget: "list",
              required: true,
              collapsed: true,
              default: [{ content: "" }, { content: "" }, { content: "" }],
              summary: "{{content | truncate(50)}}",
              fields: [
                {
                  name: "content",
                  label: "Item Content",
                  widget: "richtext",
                  required: false,
                  editor_components: ec("sectionBuilder"),
                },
                {
                  ...utilitiesField,
                  label: "Item Styles & Attributes",
                },
              ],
            },
            {
              ...utilitiesField,
              label: "Group Styles & Attributes",
            },
            {
              name: "layoutOptions",
              label: "Layout Options",
              hint: "Manually select a layout and related options",
              widget: "object",
              required: false,
              collapsed: true,
              i18n: true,
              types: [
                layoutTypeSwitcher,
                layoutTypeGridFluid,
                layoutTypeCluster,
                layoutTypeFauxMasonry,
                layoutTypeNone,
              ],
            },
          ],
        },
        {
          name: "collection",
          label: "Collection",
          fields: [
            {
              name: "collection",
              label: "Select a collection to display",
              widget: "select",
              required: true,
              multiple: false,
              dropdown_threshold: 12,
              default: "all",
              options: [
                { value: "all", label: "All Collections" },
                { value: "pages", label: "Pages" },
                ...activeCollections.map((collection) => ({
                  value: collection.name,
                  label: collection.label || collection.name,
                })),
              ],
            },
            {
              name: "sortAndFilterOptions",
              label: "Sort & Filter Options",
              label_singular: "Sort & Filter Option",
              widget: "object",
              required: false,
              i18n: true,
              fields: [
                {
                  name: "sortCriterias",
                  label: "Sorting rules to apply on the Collection",
                  widget: "list",
                  required: false,
                  collapsed: true,
                  summary: "{{direction}}",
                  typeKey: "by",
                  types: [
                    {
                      name: "date",
                      label: "Sort by Date",
                      fields: [
                        {
                          name: "direction",
                          label: "Sort Direction",
                          widget: "select",
                          collapsed: true,
                          default: "desc",
                          options: [
                            { value: "asc", label: "Ascending" },
                            { value: "desc", label: "Descending" },
                          ],
                        },
                      ],
                    },
                    {
                      name: "title",
                      label: "Sort by Title",
                      collapsed: true,
                      fields: [
                        {
                          name: "direction",
                          label: "Sort Direction",
                          widget: "select",
                          default: "asc",
                          options: [
                            { value: "asc", label: "Ascending" },
                            { value: "desc", label: "Descending" },
                          ],
                        },
                      ],
                    },
                  ],
                },
                {
                  name: "filters",
                  label: "Filters",
                  label_singular: "Filter",
                  hint: "Filtering rules to apply on the Collection",
                  widget: "list",
                  required: false,
                  collapsed: true,
                  summary: "{{value}}",
                  typeKey: "by",
                  types: [
                    {
                      name: "tag",
                      label: "Filter by Tag",
                      fields: [
                        {
                          name: "value",
                          label: "Tag Name",
                          hint: "Tags must first exist in the in [Data Files > Translated Data](/admin/#/collections/dataFiles/entries/translatedData)",
                          widget: "relation",
                          collection: "dataFiles",
                          file: "translatedData",
                          value_field: "tagsList.*.slug",
                          display_fields: ["tagsList.*.label"],
                          required: true,
                          multiple: true,
                        },
                      ],
                    },
                    {
                      name: "name",
                      label: "Filter by Name",
                      fields: [
                        {
                          name: "value",
                          label: "Name matches",
                          hint: "Case-insensitive, partial match. Provide one or more values; an item matches if any value is found in its name.",
                          widget: "list",
                          allow_add: true,
                          required: true,
                          field: {
                            name: "value",
                            label: "Value",
                            widget: "string",
                          },
                        },
                      ],
                    },
                    {
                      name: "first",
                      label: "First",
                      fields: [
                        {
                          name: "value",
                          label: "Count",
                          hint: "Only display the first x items",
                          widget: "number",
                          required: true,
                          default: 3,
                        },
                      ],
                    },
                    {
                      name: "last",
                      label: "Last",
                      fields: [
                        {
                          name: "value",
                          label: "Count",
                          hint: "Only display the last x items",
                          widget: "number",
                          required: true,
                          default: 3,
                        },
                      ],
                    },
                  ],
                },
                {
                  name: "exclusions",
                  label: "Exclusions",
                  label_singular: "Exclusion",
                  widget: "boolean",
                  required: false,
                  default: false,
                  hint: "When enabled, the defined filters will exclude items instead of including them. For example, if you set a Tag filter with 'example' value and enable Exclusions, items with 'example' tag will not be displayed in the section.",
                },
                keepVisibleField,
              ],
            },
            {
              ...utilitiesField,
              label: "Group Styles & Attributes",
            },
            {
              name: "layoutOptions",
              label: "Layout Options",
              hint: "Manually select a layout and related options",
              widget: "object",
              required: false,
              collapsed: true,
              i18n: true,
              types: [
                layoutTypeSwitcher,
                layoutTypeGridFluid,
                layoutTypeCluster,
                layoutTypeFauxMasonry,
                layoutTypeNone,
              ],
            },
            {
              name: "itemPartial",
              label: "Item Partial",
              hint: "Select a custom partial to be used to display items",
              widget: "relation",
              collection: "htmlPartials",
              required: false,
              value_field: "{{slug}}",
            },
          ],
        },
        {
          name: "flow",
          label: "Flow",
          fields: [
            {
              name: "items",
              label: "Flow Items",
              label_singular: "Flow Item",
              widget: "list",
              required: true,
              collapsed: false,
              summary: "{{content | truncate(50)}}",
              default: [{ content: "" }, { content: "" }],
              fields: [
                {
                  name: "content",
                  label: "Item Content",
                  widget: "richtext",
                  required: false,
                  editor_components: ec("sectionBuilder"),
                },
                {
                  ...utilitiesField,
                  label: "Item Styles & Attributes",
                },
              ],
            },
            {
              ...utilitiesField,
              label: "Group Styles & Attributes",
            },
            {
              name: "layoutOptions",
              label: "Layout Options",
              hint: "Manually select a layout and related options",
              widget: "object",
              required: false,
              collapsed: true,
              i18n: true,
              types: [layoutTypeFlow, layoutTypeNone],
            },
          ],
        },
        {
          name: "reel",
          label: "Reel",
          fields: [
            {
              name: "items",
              label: "Reel Items",
              label_singular: "Reel Item",
              widget: "list",
              required: true,
              collapsed: false,
              summary: "{{content | truncate(50)}}",
              default: [{ content: "" }, { content: "" }],
              fields: [
                {
                  name: "content",
                  label: "Item Content",
                  widget: "richtext",
                  required: false,
                  editor_components: ec("sectionBuilder"),
                },
                {
                  ...utilitiesField,
                  label: "Item Styles & Attributes",
                },
              ],
            },
            {
              ...utilitiesField,
              label: "Group Styles & Attributes",
            },
            {
              name: "layoutOptions",
              label: "Layout Options",
              hint: "Manually select a layout and related options",
              widget: "object",
              required: false,
              collapsed: true,
              i18n: true,
              types: [layoutTypeReel, layoutTypeNone],
            },
          ],
        },
        // {
        //   name: "cover",
        //   label: "Cover: Fixed height section with optional padding",
        //   widget: "object",
        //   required: false,
        //   i18n: true,
        //   fields: [
        //     {
        //       name: "minHeight",
        //       label: "Min Height",
        //       widget: "string",
        //       hint: "The minimum height of the cover (e.g. 100svh [default], 30rem, 800px)",
        //       required: false,
        //     },
        //     {
        //       name: "noPadding",
        //       label: "Remove Default Padding",
        //       widget: "boolean",
        //       required: false,
        //     },
        //     {
        //       name: "gap",
        //       label: "Gap",
        //       widget: "string",
        //       hint: "The gap between blocks (e.g. 1em [default], var(--step-2) [fluid type scale], 0 [no gap])",
        //       required: false,
        //     },
        //     {
        //       name: "class",
        //       label: "Class Names",
        //       widget: "string",
        //       hint: "Additional class names to add to the section (e.g. 'my-class another-class')",
        //       required: false,
        //     },
        //   ],
        // },
        // {
        //   name: "custom",
        //   label: "Custom: Use your own Section Layout",
        //   widget: "object",
        //   required: false,
        //   i18n: true,
        //   fields: [],
        // },
      ],
    },
    sectionFooterField("sectionBuilder"),
    sectionWrapperField,
  ],
  pattern:
    /^{%\s*sectionBuilder\s*([^>]*?)\s*%}\s*([\S\s]*?)\s*{%\s*endsectionBuilder\s*%}$/gm,
  fromBlock: function (match) {
    const sectionAttributes = match[1];
    const sectionInner = match[2];

    const { header, footer } = parseSectionHeaderFooter(sectionInner);

    // Extract all areas with their attributes.
    // `extractAllSectionAreaDataMultipleTags` promotes `class`/`tag` into
    // `area.utilities`; the body parsers merge leftover raw attrs +
    // `layoutOptions` into the same styles object shape.
    const areas = extractAllSectionAreaDataMultipleTags(sectionInner || "", [
      "area",
      "areaRaw",
      "twoColumns",
      "grid",
      "collection",
      "flow",
      "reel",
    ]);

    // Enrich complex area types with structured data.
    const processedAreas = areas.map((area) => {
      const mergedUtilities = (parsed) => {
        const styles = {
          ...(area.utilities || {}),
          ...(parsed?.utilities || {}),
        };
        return Object.keys(styles).length ? { utilities: styles } : {};
      };
      if (area.tagName === "twoColumns") {
        const parsed = parseTwoColumnsBody({
          attributes: area.attributes,
          content: area.content,
        });

        return {
          type: "twoColumns",
          ...mergedUtilities(parsed),
          layoutOptions: parsed?.layoutOptions || {},
          itemLeft: parsed?.itemLeft,
          itemRight: parsed?.itemRight,
        };
      }
      if (area.tagName === "grid") {
        const parsed = parseGridBody({
          attributes: area.attributes,
          content: area.content,
        });
        return {
          type: "grid",
          ...mergedUtilities(parsed),
          layoutOptions: parsed?.layoutOptions || {},
          items: parsed?.items || [],
        };
      }
      if (area.tagName === "collection") {
        const parsed = parseCollectionBody({
          attributes: area.attributes,
          content: area.content,
        });
        return {
          type: "collection",
          ...mergedUtilities(parsed),
          layoutOptions: parsed?.layoutOptions || {},
          collection: parsed?.collection,
          sortAndFilterOptions: parsed?.sortAndFilterOptions,
          itemPartial: parsed?.itemPartial,
        };
      }
      if (area.tagName === "flow") {
        const parsed = parseFlowBody({
          attributes: area.attributes,
          content: area.content,
        });
        return {
          type: "flow",
          ...mergedUtilities(parsed),
          layoutOptions: parsed?.layoutOptions || {},
          items: parsed?.items || [],
        };
      }
      if (area.tagName === "reel") {
        const parsed = parseReelBody({
          attributes: area.attributes,
          content: area.content,
        });
        return {
          type: "reel",
          ...mergedUtilities(parsed),
          layoutOptions: parsed?.layoutOptions || {},
          items: parsed?.items || [],
        };
      }
      // `area` and `areaRaw`: map `tagName` (parser output) onto `type`
      // (the sectionBuilder areas-list discriminator expected by Decap).
      // Leftover raw attributes fold into `utilities.attributes`.
      if (area.tagName === "area" || area.tagName === "areaRaw") {
        const styles = {
          ...(area.utilities || {}),
          ...(area.attributes ? { attributes: area.attributes } : {}),
        };
        return {
          type: area.tagName,
          ...(Object.keys(styles).length ? { utilities: styles } : {}),
          content: area.content,
        };
      }
      return area;
    });

    return {
      header,
      footer,
      areas: processedAreas,
      sectionWrapper: parseSectionWrapper(sectionAttributes),
    };
  },
  toBlock: function (data) {
    const { headerContent, footerContent } = buildSectionHeaderFooterMarkup({
      header: data?.header,
      footer: data?.footer,
    });

    const areasStr = data?.areas?.length
      ? data.areas
          .filter(Boolean)
          .map((area) => {
            switch (area.type) {
              case "twoColumns":
                return buildTwoColumnsBody({
                  class: area.class,
                  utilities: area.utilities,
                  layoutOptions: area.layoutOptions,
                  attributes: area.attributes,
                  itemLeft: area.itemLeft,
                  itemRight: area.itemRight,
                });

              case "grid":
                return buildGridBody({
                  class: area.class,
                  utilities: area.utilities,
                  layoutOptions: area.layoutOptions,
                  attributes: area.attributes,
                  items: area.items,
                });

              case "collection":
                return buildCollectionBody({
                  collection: area.collection,
                  sortAndFilterOptions: area.sortAndFilterOptions,
                  class: area.class,
                  utilities: area.utilities,
                  layoutOptions: area.layoutOptions,
                  attributes: area.attributes,
                  itemPartial: area.itemPartial,
                });

              case "flow":
                return buildFlowBody({
                  class: area.class,
                  utilities: area.utilities,
                  layoutOptions: area.layoutOptions,
                  attributes: area.attributes,
                  items: area.items,
                });

              case "reel":
                return buildReelBody({
                  class: area.class,
                  utilities: area.utilities,
                  layoutOptions: area.layoutOptions,
                  attributes: area.attributes,
                  items: area.items,
                });

              case "areaRaw": {
                if (!area.content) return "";
                const areaAttrs = njkAttrsStringFromSectionAreaData(area);
                return `{% areaRaw ${areaAttrs} %}
${area.content}
{% endareaRaw %}`;
              }

              case "area":
              default: {
                if (!area.content) return "";
                const areaAttrs = njkAttrsStringFromSectionAreaData(area);
                return `{% area ${areaAttrs} %}
${area.content}
{% endarea %}`;
              }
            }
          })
          .filter(Boolean)
          .join("\n")
      : "";

    const sectionAttrsStr = buildSectionWrapperString(data?.sectionWrapper);

    return `{% sectionBuilder ${sectionAttrsStr} %}
${headerContent}
${areasStr}
${footerContent}
{% endsectionBuilder %}`;
  },
  // toPreview: (data) =>
  //   asyncPreview(
  //     getRenderer().renderSection({
  //       type: "sectionBuilder",
  //       ...(data || {}),
  //     }),
  //   ),
};

export const sections = {
  id: "sections",
  label: "Sections",
  icon: "open_jam",
  fields: [],
  pattern:
    /^{%\s*sections\s*([^>]*?)\s*%}\s*([\S\s]*?)\s*{%\s*endsections\s*%}$/gm,
  fromBlock: function (match) {
    return {};
  },
  toBlock: function (data) {
    return `{% sections %}{% endsections %}`;
  },
  // toPreview: () => {
  //   const el = document.createElement("div");
  //   el.className = "cms-sections-slot";
  //   sectionsSlots.add(el);
  //   setHtml(el, previewState.sectionsHtml || SECTIONS_EMPTY_NOTE);
  //   return el;
  // },
};

// Example for project specific component def

// export const homeHeader = {
//   id: "homeHeader",
//   label: "Home Header",
//   // icon: "lunch_dining",
//   fields: [
//     {
//       name: "preHeading",
//       label: "Pre Heading",
//       widget: "string",
//       required: true,
//     },
//     {
//       name: "heading",
//       label: "Heading",
//       widget: "string",
//       required: true,
//     },
//     {
//       name: "bottom",
//       label: "Bottom",
//       widget: "richtext",
//       required: false,
//     },
//   ],
//   pattern:
//     /^{% component "home-header\.md", { preHeading: "(?<preHeading>.*?)", heading: "(?<heading>.*?)", bottom: "(?<bottom>.*?)" } %}$/ms,
//   fromBlock: function (match) {
//     return {
//       preHeading: match?.groups?.preHeading,
//       heading: match?.groups?.heading,
//       bottom: inlineToMultiline(match?.groups?.bottom) || "",
//     };
//   },
//   toBlock: function ({ preHeading, heading, bottom }) {
//     const escapedBottom = multilineToInline(bottom) || "";
//     return `{% component "home-header.md", { preHeading: "${preHeading}", heading: "${heading}", bottom: "${escapedBottom}" } %}`;
//   },
//   toPreview: function (data) {
//     return `TEST`;
//   },
// };
