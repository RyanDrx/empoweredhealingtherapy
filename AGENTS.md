# Agent Guide

## Start Here

This repository is an Astro site for Empowered Healing Counseling. The canonical project root is the repository root. Do not look for or recreate the old nested `theme/` app; it was promoted to root.

## Commands

- Install dependencies: `npm install`
- Start local development: `npm run dev`
- Build: `npm run build` runs the typecheck and the tests first, then builds. A type error or a failing test stops the build, on Netlify too.
- Preview build: `npm run preview`
- Format: `npm run format`
- Test: `npm test` runs the node:test suites under `netlify/lib/` and `src/utils/` (Node 22+ strips the types itself). There are no tests for the pages or components.
- Typecheck: `npm run typecheck` runs `astro check` on `src/` (root `tsconfig.json`, Astro's strictest preset) and `tsc` on the Netlify function. `@astrojs/language-server` is pinned in `overrides` because newer releases need Astro 5; drop the pin when Astro is upgraded.

Use the root directory for all commands.

## Structure

- `src/pages/` contains routes.
- `src/components/` contains shared UI. Prefer existing section, hero, form, card, and core components before creating new ones.
- `src/layouts/` contains layout shells.
- `src/config/settings.js` contains site metadata.
- `src/config/nav.js` and `src/config/footer.js` control primary navigation and footer links.
- `src/styles/` contains global CSS and design tokens.
- `public/cms/` contains editable JSON content used by page routes.
- `public/assets/` contains public images, fonts, favicons, and CMS media.
- `public/llms.txt` gives AI agents a concise public-facing map of important pages and content boundaries.
- `astro.config.mjs` contains Astro integrations and the Netlify CMS collection schema.
- `netlify.toml` contains deployment settings.
- `netlify/functions/on-deploy.mts` runs after each production deploy and submits changed sitemap pages to IndexNow; `netlify/lib/indexnow.ts` holds the logic and its tests.

## Content Rules

Most business copy is CMS-backed JSON, not hardcoded page text. Before editing page copy, check `public/cms/*.json` and `public/cms/ResourceLinks/*.json`.

When adding or renaming CMS fields, update:

1. the JSON content file in `public/cms/`
2. the matching collection field in `astro.config.mjs`
3. the Astro page/component that reads the field

## Implementation Rules

- Preserve existing Astro component patterns.
- Tailwind CSS is available through the Vite plugin for small utility-class additions. Prefer existing component CSS for broad styling changes.
- Keep user-facing design changes separate from structural cleanup unless explicitly requested.
- Do not commit generated `dist/`, local `.netlify/`, dependencies, logs, or editor files.
- Run `npm run build` before claiming structural changes are complete.

## Deployment Notes

Netlify builds from the repository root and publishes `dist/`. The Node version is set in `netlify.toml` and `.nvmrc`.

### Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `INDEXNOW_KEY` | unset (IndexNow skipped) | 8 to 128 letters, digits or dashes, made once with `openssl rand -hex 16`, set on the Netlify site only. The build writes `/<key>.txt`; `netlify/functions/on-deploy.mts` submits changed sitemap pages to IndexNow after each production deploy, comparing ETags kept in the `indexnow` Netlify Blobs store. |
