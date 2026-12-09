# Tasks: Sveltia asset metadata in `{% image %}`

## Task 1: export `manifestKey()`
**Description:** make the existing private `manifestKey` in `image-manifest.js` an export so `image.js` reuses the CMS-path normalizer.
**Acceptance:**
- [ ] `manifestKey` importable; no behavior change
**Verification:** `npm test`
**Dependencies:** none
**Files:** `src/config-11ty/image-manifest.js`
**Scope:** S

## Task 2: `data-*`/`aria-*` passthrough in `prepareImageArgs`
**Description:** keys matching `/^(?:data-|aria-)/` in args move from `...opts` into `computedImgAttributes`, so manual `data-credit` etc. reach markup (and override metadata).
**Acceptance:**
- [ ] `prepareImageArgs({src:"/x", "data-credit":"y"})` → `imgAttributes["data-credit"]==="y"` and absent from `opts`
- [ ] `imgAttributes["data-*"]` still merged (existing path)
**Verification:** `node --test src/config-11ty/shortcodes/components/image.args.test.js` (red→green)
**Dependencies:** none
**Files:** `src/config-11ty/shortcodes/components/image.args.js`, `image.args.test.js`
**Scope:** S

## Task 3: metadata read + fill-only merge
**Description:** `assetRepoPath(src)`, `readAssetMetadata(path)` (ENOENT→null silent, other→`warnOnce`), `localized(v,lang)`, `applyAssetMeta(args,meta,lang)` mapping the full spec table; wired into `image()` before `prepareImageArgs`, gated by `isManifestSource`, lang = `ctx.lang || page.lang || defaultLangCode`.
**Acceptance:**
- [ ] `assetRepoPath("/_images/x.jpg")` === `"_content/_images/x.jpg"`; non-media → null
- [ ] `applyAssetMeta` fills all spec-table keys, explicit args/imgAttributes win, `fields` → `data-field-*`, i18n values localized
- [ ] `readAssetMetadata`: missing/invalid → null; valid JSON → object
**Verification:** `node --test src/config-11ty/shortcodes/components/image.test.js`
**Dependencies:** T1, T2
**Files:** `src/config-11ty/shortcodes/components/image.js`, `image.test.js`
**Scope:** M

## Task 4: `returnType:"json"` + `generateObject` + `objectToHtml`
**Description:** `Image()` returns stats; `Image.generateObject(stats,{},{},{htmlOptions})` → tree; `objectToHtml` serializes with per-value escaping; LQIP decorates the img node (`style` merge, `fetchpriority` delete); delete `rewriteImgTag`.
**Acceptance:**
- [ ] `objectToHtml({img:{src:"a",alt:"b"}})` → `<img src="a" alt="b">`
- [ ] picture tree → `<picture>` + children serialized, `@children` skipped
- [ ] `"` and `<` in values escaped (credit HTML safe)
- [ ] emitted markup equivalent to pre-change on a real build (LQIP intact)
**Verification:** `image.test.js` + `npm run build:content` diff check on a fixture image
**Dependencies:** T3
**Files:** `src/config-11ty/shortcodes/components/image.js`, `image.test.js`
**Scope:** M
