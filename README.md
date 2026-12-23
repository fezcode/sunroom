# Sunroom

Copy-in React components based on the fezcode.studio **Daylight** design: bright, rounded,
product-first. It works like [shadcn/ui](https://ui.shadcn.com): components are copied into your
project as source you own, not installed as a dependency.

- React 19, TypeScript, Tailwind CSS v4, accessible primitives from Radix, icons from Phosphor.
- The Sunroom tokens as Tailwind theme values: paper and ink, one colour per app (terracotta,
  sage, brass, indigo, blue) with a tint and readable text on it, Bricolage Grotesque and Inter,
  32/20/14px radii, slow eased motion that stops under `prefers-reduced-motion`.
- Sunroom's signature pieces: the moving colour field (`Flow`), app tiles, drifting shapes,
  preview windows, the marquee strip and the morphing mark.
- A `sunroom` CLI, and a registry in shadcn's format, so `npx shadcn add <url>` works too.

## What's in it

**66 components**

- **Sunroom:** arrive, flow, mark (and logo), marquee (and strip), shapes, tile, window
- **Actions:** button, button group, chip
- **Forms:** calendar, checkbox, combobox, date picker (and range), field, form (React Hook Form + Zod),
  input, input group, input OTP, label, native select, radio group, select, slider, switch, textarea, toggle group
- **Data and display:** accordion, aspect ratio, avatar, badge, card, carousel, chart (Recharts), collapsible,
  data table (TanStack Table: sort, filter, select, columns, pages), empty, item, kbd, resizable, scroll area,
  separator, stat, table, typography (prose)
- **Overlays:** alert dialog, context menu, dialog, drawer, dropdown menu, hover card, popover, sheet, tooltip
- **Navigation:** breadcrumb, command (palette), menubar, navigation menu, pagination, sidebar, tabs
- **Feedback:** alert, progress, skeleton, spinner, toast

**10 blocks** (whole pages, installed with `sunroom add <name>`, previewed at desktop, tablet and
phone widths in the docs): landing, pricing, not found, dashboard, settings, inbox, sign in, sign up,
Drops upload, planner.

## Use it

Docs: **https://fezcode.com/sunroom/**

In a React project with Tailwind v4 set up (for Vite: `@tailwindcss/vite`). The CLI is the `sunroom`
package on npm: one dependency-free file, run with npx.

```bash
npx sunroom init                     # theme, cn(), fonts; wires the theme into your CSS
npx sunroom add button dialog select # each component brings its dependencies
npx sunroom add --all                # every component; --blocks for the pages too
npx sunroom list
```

Imports are rewritten to your `@/` alias if your tsconfig has one, otherwise to relative paths,
so no alias setup is needed. Re-running `add` never overwrites your edits unless you pass
`--overwrite`.

With the official CLI: `npx shadcn@latest add https://fezcode.com/sunroom/r/button.json`.

## Versions

Each component, block, the theme and the utils have their own version and changelog, shown on their docs page
and gathered on the [changelog page](https://fezcode.com/sunroom/#/docs/changelog). The CLI remembers what it
installed in `sunroom.json`, so:

```bash
npx sunroom outdated            # what has a newer version, what changed, and whether you edited your copy
npx sunroom add sidebar --diff  # how your copy differs from the registry; writes nothing
npx sunroom add sidebar         # updates files you never edited; edited ones need --overwrite
```

The CLI's npm version is separate from the components' versions.

## Hosting

`.github/workflows/pages.yml` checks everything (types, tests, registry), builds the docs with
`DOCS_BASE=/sunroom/`, the registry with `REGISTRY_URL=https://fezcode.com/sunroom` and the
CLI tarball, and publishes `dist/` with GitHub Pages on every push to `main`. As a project site of
the fezcode account it is served under the account's custom domain, fezcode.com.

## Releasing the CLI

The CLI is published to npm as [`sunroom`](https://www.npmjs.com/package/sunroom). Components don't
need a release: the CLI fetches them from the registry, so a push to `main` is enough (bump the
changed items' versions; see AGENTS.md). Publish only when `cli/` changes:

1. Bump `version` in `package.json` (the CLI package takes its version from there).
2. Run `npm run publish:cli` in your own terminal. It builds the site and the tarball, then publishes
   `./dist/sunroom.tgz`. npm asks for two-factor approval, so run it where you can answer.
3. Commit and push.

The npm page shows `cli/README.md`.

### Accents

Sage is the default accent (as in fezcodex's Studio theme). Any subtree can take an app colour:

```tsx
<section data-accent="terra">…</section>
```

## Work on it

```bash
npm install
npm run dev            # docs site on http://localhost:5199 (also serves the registry at /r)
npm run check          # typecheck, unit + accessibility tests, registry build and consistency check
npm run test:e2e       # fresh app -> sunroom init/add --all -> tsc -> vite build -> browser checks -> shadcn CLI
npm run test:docs      # builds the docs and checks all 81 pages in a browser (previews, code, phone width, axe)
```

| Path | What |
| --- | --- |
| `registry/ui` | Components (what gets copied) |
| `registry/meta` | One registry entry per item |
| `registry/demos`, `registry/tests` | Docs examples and tests |
| `registry/styles/sunroom.css`, `registry/lib/utils.ts` | Theme and `cn()` |
| `scripts/` | Registry build and check |
| `cli/` | The `sunroom` CLI |
| `www/` | Docs site |
| `e2e/` | End-to-end test |

The design comes from `fezcode.studio/landing/DESIGN.md` and fezcodex's Studio theme.
