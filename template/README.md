# Poko website template

Minimal website setup consuming the [`poko-website-builder`](https://github.com/m4rrc0/poko-website-builder) engine.

Template source: [https://github.com/m4rrc0/poko-website-template](https://github.com/m4rrc0/poko-website-template)

## Layout

- `package.json` — depends on the engine, exposes `poko build` / `poko dev`
- `eleventy.config.js` — thin re-export of the engine configuration
- `.env` — optional environment variables (copy from `.env.example`)
- `_content/` — everything specific to this website
  - `_config/index.js` — CMS collections and singletons
  - `_data/globalSettings.yaml` — site name, languages, collections
  - `_data/brand.yaml` — colors, typography, layout scales

## Usage

```sh
git init
npm install    # or: bun install
npm run dev    # build, watch and serve on http://localhost:8080
npm run build  # write the site to dist/
```

## Customize config

```sh
cp .env.example .env
```

Then configure environment variables according to your project

## Updating from the template

`.github/workflows/template-sync.yml` keeps this repo in sync with the
upstream [poko template](https://github.com/m4rrc0/poko-website-template),
the way a fork follows its upstream. Weekly (or via **Actions → Sync
template → Run workflow**) it merges upstream changes and opens/updates a
pull request on the `poko-upgrade` branch — your own commits are preserved;
real conflicts land in the PR for review.

- Engine updates ride the npm package instead: `npm run upgrade`.
- Merge policy lives in `.gitattributes` (e.g. `_content/**` always stays
  yours) — edit it to change ownership.
- To also receive `.github/workflows/**` updates and get preview builds on
  the sync branch, add a `SYNC_TOKEN` secret: a fine-grained PAT scoped to
  this repo with **Contents, Pull requests and Workflows** (Read+Write).
- Manual alternative for advanced users:
  `git remote add upstream https://github.com/m4rrc0/poko-website-template.git`
  then `git fetch upstream && git merge upstream/main`.
