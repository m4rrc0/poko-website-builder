# ADR-003: npm package contents policy

## Status

Accepted

## Date

2026-12-08

## Context

The engine ships as unbundled source via a `files` whitelist
(`LICENSES`, `assets`, `eleventy.config.js`, `env.config.js`, `scripts`,
`src`). A `pack` audit (2026-12-08) found the tarball carried:

- `src/config-11ty/plugins/cms-config/preview/generated/` (~218KB) —
  gitignored per-site preview modules, regenerated at plugin setup. They
  shipped anyway because **`files` overrides `.gitignore` entirely** — and
  they embedded the last locally-built site's partials (real client
  content) into every release.
- Colocated `*.test.js`, scratch files (`*.bak`, `*.new`), in-source docs
  (`preview/docs.md`, plugin `README.md`s), and repo-only scripts
  (`dev.ts`, `sync-template.js`, `run.js`).

A root `.npmignore` does **not** apply when `files` is present; npm only
consults `.npmignore` files inside whitelisted directories — hence
`src/.npmignore` + `scripts/.npmignore`.

## Decision

Exclude via nested `.npmignore`:

- `**/*.test.js`, `**/*.bak`, `**/*.new`
- `config-11ty/plugins/cms-config/preview/generated/` (under `src/`) —
  safe: `cms-config/index.js` writes all 6 modules (`mkdir` +
  `writeIfChanged`, `ensureIconsModule`) before esbuild bundles
  `preview-renderer.entry.js`; nothing imports them outside that bundle
  path.
- `scripts/`: `dev.ts`, `sync-template.js`, `run.js` — repo tooling;
  consumers use the `poko` bin (`cli.js` → `deploy-cloudflare.mjs`) and
  the `eleventy-build.js` compat shim.
- `**/docs.md`, `src/**/README.md` — internal docs stay on GitHub.

Deliberately kept: `assets/` brand images, `src/themes/test/`,
`LICENSES/`, `src/content-static/` (copied to consumer output),
`assets/js/instant-page.js` (passthrough'd into every site).

Result: 182 files, ~443KB packed / ~1.3MB unpacked (was ~550KB / ~1.6MB),
and no more site content leaking into releases.

`pack:check` (run by `preversion`) is enforced, not eyeball-only:
`scripts/check-pack.mjs` fails the release when a shipped path matches an
`.npmignore` rule — rules are read from the ignore files themselves, so
new exclusions self-register — when a hardcoded forbidden path ships
(`preview/generated/`), or when ceilings break (210 files / 1.5MB
unpacked). It also warns on a root `.npmignore`, which npm ignores under
`files`.

## Dependency footprint (separate concern)

The tarball is small; the **install** is not. Measured under
`node_modules`: `@sveltia/cms` ~81MB, `@tabler/icons` ~46MB,
`simple-icons` ~25MB, `esbuild` ~12MB — ~164MB of ~665MB total.

- `@sveltia/cms` is only needed when `CMS_IMPORT=npm` (default: `cdn`) →
  candidate for `optionalDependencies`.
- Icon packs are build-time assets → candidates for
  `optionalDependencies` or slimmer per-icon imports.

Not decided — recorded as the next lever if install size becomes a
problem.
