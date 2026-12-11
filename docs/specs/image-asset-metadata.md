# Spec: Sveltia asset metadata in the `{% image %}` shortcode

Status: **implemented and shipped** — `865745c` (feature + post-review
hardening). Suite: 105/105. Related regression fixes discovered during dist
verification: `823aead` (cascade splat in partials), `122f2d9` (`og:image`) —
details at the bottom.

## Objective

Sveltia CMS (`media_libraries.default.config.metadata: true`, already enabled in
`config.js`) writes per-asset metadata to `.sveltia/media/<repo-asset-path>.json`
— `credit`, `source`, `license`, `alt`, `description` (locale-keyed), `tags`,
`focus {x,y}`, custom `fields`. When the `{% image %}` shortcode renders a
CMS-managed image, that JSON should be read and merged into the emitted markup.
Attributes declared on the shortcode (or `imgAttributes`) always win.

## Mechanism

- Gate: `isManifestSource(args.src)` (same regex as the preview manifest:
  `_images|_files|_assets|_media` path segment, non-URL).
- Path: `.sveltia/media/${CONTENT_DIR}${manifestKey(src)}.json`, resolved
  against `process.cwd()` (repo root) — mirrors Sveltia's convention
  (`media_folder: /${CONTENT_DIR}/_images`, `public_folder: /_images`).
- Read via `readTextFile` (`src/utils/runtime.js`). **No cache** — uncached
  reads cost ≲1 ms each; makes `--serve` correct by construction. Missing file
  is the common case → `null`, silent on ENOENT, `warnOnce` on other errors.
  Bun verified: `Bun.file().text()` ENOENT carries a Node-compatible `.code`
  — silent in a real Bun build; no `fileExists` helper needed.
- Locale pick for `alt`/`description`/localized `fields`:
  `meta[k]?.[lang] ?? meta[k]?._default ?? Object.values(meta[k] ?? {})[0]` —
  `lang = this.ctx?.lang || this.page?.lang || defaultLangCode`; a plain string
  value is used as-is.

## Metadata → attribute mapping (all emitted, escaped)

| metadata | emitted as |
|---|---|
| `alt.{lang\|_default}` | `alt` |
| `focus.{x,y}` | `objectPosition` = `"x% y%"` |
| `credit` | `data-credit` |
| `license.{name,url}` | `data-license-name`, `data-license-url` |
| `description.{lang}` | `data-description` |
| `source.{service,id,url}` | `data-source-{service,id,url}` |
| `tags[]` | `data-tags` (JSON.stringify) |
| `fields.<name>` | `data-field-<name>` (localized if object, else `String(v)`) — `<name>` must match `[a-zA-Z0-9_-]+`, else skipped with `warnOnce` (attr names aren't escaped) |

Fill semantics: a key is only set when absent from `args[k]` AND
`args.imgAttributes?.[k]` (explicit shortcode attrs and imgAttributes win —
including `alt=""` to deliberately blank it). Nullish metadata values emit
nothing (`credit: null` → no `data-credit`).

`alt` additionally defaults to `""` when nothing provides it anywhere
(`prepareImageArgs`: `alt ?? imgAttributes?.alt ?? ""`) — decorative per HTML
spec; it keeps bare `{% image %}` calls off eleventy-img's missing-alt throw
and preserves a nested `imgAttributes.alt`. The fill is surfaced via
`warnOnce` (`img.alt.default`) so forgotten alts stay findable.

## Markup path (why json + manual serialize)

`returnType: "html"` routes through eleventy-img's `generateHTML`, which escapes
only `alt` — `data-credit` carrying HTML would be emitted raw (broken/unsafe).
Switching to `returnType: "json"` gives the stats object;
`Image.generateObject(stats, {}, {}, { htmlOptions })` (exported on the main
entry) resolves lowsrc/srcset/sizes/`<picture>` structure; a ~20-line
`objectToHtml` serializer escapes **every** attribute value uniformly
(inline output only — `whitespaceMode:"block"` unsupported; nothing sets it).

Side benefit: LQIP decoration and the `width`→`1x`/`2x` srcset rewrite mutate
tree nodes directly (`imgNode.style`, `delete imgNode.fetchpriority`,
`node.srcset` on img + `<source>` children) — the regex post-processing
(`rewriteImgTag`, serialized-string replace) is gone.

## Behavior notes (deltas vs. pre-change output)

- Previously-silent `data-*`/`aria-*` shortcode args (e.g. `data-no-lqip`) now
  emit literally on `<img>` — deliberate, but a markup diff for existing calls.
- Under the LQIP preload gate, `delete imgNode.fetchpriority` removes any
  value, not just `"high"` (the old regex removed only `="high"`) — matches
  the "hi-res must not race the LQIP" intent.
- `data-field-<name>`: attribute *values* are escaped, names are not — hence
  the `[a-zA-Z0-9_-]+` gate (unsafe names skipped + `warnOnce`, not emitted).

## Files

- `src/config-11ty/image-manifest.js` — `export` existing `manifestKey()`.
- `src/config-11ty/shortcodes/components/image.js` — metadata read, fill,
  json returnType, `generateObject`+`objectToHtml`, LQIP on the tree.
- `src/config-11ty/shortcodes/components/image.args.js` — `data-*`/`aria-*`
  top-level args route into `imgAttributes` (today they fall into `...opts` →
  Image options, ignored). Shared with the preview stub — stays pure.
- `src/config-11ty/shortcodes/components/image.test.js` — new colocated test.

## Boundaries

- Always: `npm test` green (CONSTRAINTS floor); runtime APIs via
  `src/utils/runtime.js`; no new runtime deps (no justification needed — none
  added); keep `prepareImageArgs` pure (no fs — shared with browser preview).
- Ask first: nothing expected.
- Never: touch `template/**`, weaken CONSTRAINTS.md, commit the user's
  unrelated uncommitted work (gallery WIP, skill doc updates, AGENTS.md).

## Success criteria

- `{% image src="/_images/x.webp" %}` with a matching `.sveltia` JSON emits
  `alt`/`object-position`/`data-*` from metadata; same image without a JSON
  file renders identically to today.
- Explicit `alt`, `objectPosition`, `data-*` args and `imgAttributes` override
  metadata.
- LQIP decoration (tiny base64 + eager preload layer + head link) unchanged in
  emitted output.
- Escaped `data-credit` HTML (`<a href="…">`) produces valid markup.
- `npm test` passes; new tests cover path derivation, locale fallback, fill
  precedence, serializer escaping, missing/invalid JSON.

Verified end-to-end in `npm run build:demo`: metadata attrs emitted + escaped
(`data-credit` HTML → `&lt;a`), `_default` locale fallback, explicit-arg
precedence, `object-[x%_y%]` + LQIP `background-position` from `focus`, 85
decorative `alt=""` tags, `img ! no alt` + field-skip warnings firing.

## Related fixes discovered during verification

Two older regressions surfaced while auditing `poko-template-tests` dist —
neither caused by this feature:

- **Cascade splat** (`823aead`): `renderPartial` spreads the Eleventy data
  cascade into partial data (needed so nested partials read `collections`/
  `lang`); once `697e5f5` added `...rest` + `extraAttrsString` to 16 partials,
  every cascade key serialized as an attribute (`brand="[object Object]"`,
  `env`, raw CSS breaking attr syntax). `extraAttrsString` now subtracts
  `__cascade` keys; regression tests pin it.
- **`og:image` `[object Object]`** (`122f2d9`): `ogImageSrc` returned
  `{url, stats}` while `_metadata-default.md` stringifies the filter result —
  reverted to `return url` (no object-shape consumers remained).

## Out of scope

- CMS preview parity (browser stub has no fs; metadata via Sveltia asset store
  or a bundled manifest is a follow-up).
- `{% gallery %}`/other media shortcodes, file (non-image) assets.
- Rendering `credit` visibly (`<figcaption>`) — `data-credit` only this round.
