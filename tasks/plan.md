# Implementation Plan: Sveltia asset metadata in `{% image %}`

Spec: `docs/specs/image-asset-metadata.md` (approved through prior-turn review)

## Overview

Read `.sveltia/media/<repo-asset-path>.json` for CMS-managed images in the
`{% image %}` shortcode, merge metadata into the emitted markup as fill-only
attributes (explicit shortcode args always win), and switch the markup path to
`returnType: "json"` + `Image.generateObject` + a small escaping serializer so
`data-*` values are emitted safely.

## Architecture Decisions

- **Path derivation**: `assetRepoPath(src)` = `manifestKey(src)` →
  `${CONTENT_DIR}${key}`; metadata at `.sveltia/media/${repoPath}.json` under
  cwd. `manifestKey` becomes an export of `image-manifest.js`.
- **No cache**: uncached `readTextFile` ≲1 ms; `--serve` stays fresh.
- **Fill-only merge**: `applyAssetMeta(args, meta, lang)` — sets a key only
  when absent from `args` and `args.imgAttributes`.
- **`data-*`/`aria-*` passthrough**: `prepareImageArgs` pulls those keys out of
  `...opts` into `imgAttributes` (manual `data-credit` overrides work).
- **Serializer**: `Image.generateObject` gives `{img}|{picture:{@children}}`;
  `objectToHtml` emits it escaping every attr (eleventy-img escapes only alt).
  LQIP decorates the img tree node — `rewriteImgTag` regex deleted.

## Task List

### Phase 1: plumbing (independent, low-risk)
- [ ] T1: `image-manifest.js` — export `manifestKey()`
- [ ] T2: `image.args.js` + `image.args.test.js` — `data-*`/`aria-*` passthrough

### Checkpoint A
- [ ] `npm test` green (T2 test red→green)

### Phase 2: metadata merge (still `returnType: "html"`)
- [ ] T3: `image.js` + `image.test.js` — `assetRepoPath`, `readAssetMetadata`,
      `localized`, `applyAssetMeta`, wired into `image()`

### Checkpoint B
- [ ] `npm test` green; metadata attrs emitted through existing html path
      (unescaped — T4 fixes)

### Phase 3: json + serializer
- [ ] T4: `image.js` — `returnType:"json"`, `generateObject`, `objectToHtml`,
      LQIP on tree node, drop `rewriteImgTag`; serializer tests

### Checkpoint C
- [ ] `npm test` green; `npm run build:content` — diff emitted `<img>` markup
      vs pre-change; fixture `.sveltia` JSON verified end-to-end

## Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| `Image.generateObject` not on the default ESM export | Med | Verified: `module.exports.generateObject` on `img.js` main |
| `sizes`/`srcset`/`fallback` logic regressions | Med | `generateObject` is eleventy-img's own logic; build diff check |
| Metadata JSON malformed | Low | catch → `warnOnce`, render without meta |
| `CONTENT_PATH_PREFIX` sites | Low | `media_folder` has no prefix; `${CONTENT_DIR}${key}` mirrors Sveltia |
| data-* in `args` vs `imgAttributes` precedence | Low | `setIfAbsent` checks both |

## Open Questions

None — spec resolved all (preview parity deferred).
