# Tasks: auto-render `sections` after body

## Task 1: naive poke preprocessor
**Description:** `addPreprocessor` in `partialShortcodes/index.js` appends
`{% sections %}{% endsections %}` to every md/njk/html page — no gating.
Proves the mechanism and shows where duplicates appear.
**Acceptance:**
- [ ] `npm run build:content` succeeds
- [ ] demo index page renders the frontmatter `sectionRaw` after body
**Verification:** `npm run build:content`; inspect `dist/index.html`
**Dependencies:** none
**Files:** `src/config-11ty/plugins/partialShortcodes/index.js`
**Scope:** XS

## Task 2: shared helper `withSectionsAppended`
**Description:** export tag regex + `withSectionsAppended(content, sections)`
from `handlers.js` — appends the tag only when `sections` is a non-empty
array and content lacks a `{% sections` tag.
**Acceptance:**
- [ ] tag present / sections empty or non-array → content unchanged
- [ ] absent tag + non-empty sections → appended once
**Verification:** `node --test` on new colocated test
**Dependencies:** T1
**Files:** `src/config-11ty/plugins/partialShortcodes/handlers.js`, new `handlers.test.js`
**Scope:** S

## Task 3: preprocessor uses helper
**Description:** replace the naive poke with the gated helper.
**Acceptance:**
- [ ] tagged pages render once (no duplicates)
- [ ] demo index renders section after body
**Verification:** `npm run build:content` diff vs poke run
**Dependencies:** T2
**Files:** `src/config-11ty/plugins/partialShortcodes/index.js`
**Scope:** XS

## Task 4: preview parity
**Description:** `preview-runtime.js` renders
`renderRich(withSectionsAppended(body, entry.sections))`; drop the
body-or-sections branch.
**Acceptance:**
- [ ] body-less entry with sections previews sections
- [ ] body+sections entry (no tag) previews body then sections
- [ ] tagged body previews without duplicates
**Verification:** `npm test`; manual CMS preview check
**Dependencies:** T2
**Files:** `src/config-11ty/plugins/cms-config/preview/preview-runtime.js`
**Scope:** S
