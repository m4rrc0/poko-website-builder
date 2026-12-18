# Spec: `{% accordion %}` + `{% details %}` component (shortcodes + CMS editor component)

## Objective

Disclosure/accordion content components for body markdown. `{% details %}`
renders a `<details>` element; `{% accordion %}` optionally wraps a run of
details and can make them mutually exclusive via the native
`<details name="group">` mechanism — no JS. A Sveltia editor component
round-trips the markup.

## Decisions (agreed)

- **Exclusive is opt-in via `accordionName` only.** `_accordion` stamps `name`
  on children lacking one *only* when `accordionName` is a non-empty string.
  Bare `{% accordion %}` = non-exclusive (default). No auto-generated
  names. (The kwarg is `accordionName`, not `name`: `renderPartial` spreads
  the page data cascade into partial props and every page has a `name`
  front-matter key — destructuring `name` leaks `name="Test Page"` onto
  children. Same reason `_details` consumes `accordionName` → `name="…"`.)
- **`tag` on `{% details %}` wraps the content below the summary** when set:
  `<details><summary>…</summary><tag>content</tag></details>`. Consumed, never
  emitted as an attribute.
- Accordion wrapper element only when `tag`/`class`/attrs passed (existing
  behavior kept).
- `{% details "Title" %}` bare positional ≡ `summary="…"`;
  `{% accordion "faq" %}` ≡ `accordionName="faq"` (positionalNamed handler).
- Summary renders as inline markdown (`this.renderTemplate` "njk,md" +
  block `<p>` strip). No `<summary>` emitted when absent.

## Emitted markup (canonical CMS `toBlock` output)

```njk
{% accordion accordionName="faq" %}
{% details summary="First", open=true, class="note", tag="div" %}
Content
{% enddetails %}
{% endaccordion %}
```

## CMS editor component (`defaultEditorComponents.js`)

- `export const accordion` — auto-registered (config scans export names).
- Fields: `exclusive` object (opt-in, `collapsed`) → `name` string required
  w/ pattern `^[a-zA-Z0-9_-]+$`; `utilitiesField` (wrapper styles incl. tag);
  `items` list `summary: "{{summary | truncate(50)}}"` → `summary`
  (→`summary=` kwarg), `content` markdown, `open` boolean,
  `commonAttributesField` with the `tag` field's hint repointed to "wraps
  the item's content below the summary".
- `pattern` mirrors gallery (`{% accordion %}…{% endaccordion %}`).
- `fromBlock`: `extractAttributes` for `accordionName`/`class`/`tag` →
  `splitClassTokens` → utilities; items via `{% details %}` regex —
  `summary` kwarg or leading `"…"` positional → `summary` field,
  `open`→boolean, `tag`→item tag, `class`→item utilities, rest→item
  attributes; content = inner.
- `toBlock`: `summary` escaped via `toQuotableString`.
- `toPreview`: literal `<details name open><summary>` markup inside
  `.accordion` div (approximation, gallery-style).

## Engine changes

1. `_accordion.11ty.js` — stamp `name` only when `accordionName` is a
   non-empty string; drop `accordionCount` auto-naming.
2. `_details.11ty.js` — consume `tag` (wrap content when set) and
   `accordionName` (emit `name="…"` on the element).

## Testing

- `accordion.test.js`: update auto-naming cases → name-only stamping; add
  `tag` content-wrap case for `_details`.
- `defaultEditorComponents.test.js`: fromBlock/toBlock round-trip cases.

## Verification

`npm test` green; `npx tsc --noEmit` unchanged (baseline errors in
`dist/`+`scripts/dev.ts` only).

## Toggle (MVP)

`{% toggle %}…{% endtoggle %}` — same `<details>` markup as `_details`,
emitted as a **single line** so it can be dropped inside a list item
(`- {% toggle %}` → `<li><details>…</details></li>`), blockquote, table
cell — contexts where a col-0 newline exits the container. `_toggle`
delegates to `_details` then flattens: newlines strictly between tags
(`>\n<`) vanish, text-node newlines → space, `<pre>`/`<textarea>` regions
untouched. Positional `{% toggle "Summary" %}` → `summary` via
`positionalNamed`; all `_details` kwargs work (`open`, `accordionName`,
`tag`, class/attrs). Registered in `index.js` + `preview-njk.js`.

## Non-goals

CSS (`18_foundation.css` TODO stays follow-up); no docs; no per-item
`accordionName` override in CMS (hand-authorable).
