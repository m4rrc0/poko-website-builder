# Implementation Plan: auto-render `sections` after body

Spec: inline (approved this session — all open questions accepted)

## Overview

When a page's `sections` field is a non-empty array and its body contains no
`{% sections %}` tag, append `{% sections %}{% endsections %}` to the raw
template input so frontmatter sections render after the body content. Explicit
placement keeps working unchanged.

## Architecture Decisions

- **Eleventy preprocessor** (`addPreprocessor`, `"md,njk,html"`): runs per page
  `inputPath` before render; layouts/partials bypass it; `data` carries the
  full cascade incl. frontmatter `sections`. Verified in
  `@11ty/eleventy@3.1.2` `Template.js:715`/`getTemplates`. `.11ty.js` excluded —
  njk tags can't be appended to JS source.
- **Shared helper in `partialShortcodes/handlers.js`** — the module whose job
  is keeping build and preview from drifting. Export
  `withSectionsAppended(content, sections)` + the tag regex.
- **Preview parity**: `preview-runtime.js` applies the same helper to
  `entry.body` then a single `renderRich` — replaces the body-or-sections
  branch.
- Rejected: flag + conditional in `_main-content.md` (ordering hazards, misses
  layouts without `_main-content`); output transform (can't see source tag,
  appends outside `<main>`).

## Accepted limitations (confirmed by user)

- `{% sections` inside `{# #}` comments, `{% raw %}`, code fences, or included
  partials counts as "placed" → no auto-append (source scan only).
- Layouts containing `{% sections %}` would double-render — none exist today.
- `.11ty.js` pages never get auto-append.
- Wrong-shape `sections` data renders `""` — harmless.

## Task List

### Phase 1: poke
- [ ] T1: naive preprocessor — append tag to ALL md/njk/html pages, verify build

### Checkpoint A
- [ ] `npm run build:content` — demo index shows contrast section; tagged pages
      show duplicates (expected, proves mechanism)

### Phase 2: gated helper
- [ ] T2: `handlers.js` — export `withSectionsAppended` + `SECTIONS_TAG` regex
- [ ] T3: `partialShortcodes/index.js` — preprocessor uses helper (gate:
      non-empty `data.sections` array + tag absent)
- [ ] T4: tests for the helper

### Checkpoint B
- [ ] `npm test` green; `npm run build:content` — demo index renders section,
      no duplicates on tagged pages

### Phase 3: preview parity
- [ ] T5: `preview-runtime.js` — use helper; drop body/sections branch

### Checkpoint C
- [ ] `npm test` green; preview manual check (body-less + body+sections entries)

## Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Preprocessor runs on non-page templates | Low | Verified: only `getTemplates` inputPaths |
| Double-render when tag in included partial | Low | Documented limitation |
| Preview drift | Med | Shared helper in handlers.js |
