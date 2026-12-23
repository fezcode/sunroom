# Sunroom: agent instructions

Sunroom is a shadcn-style component framework based on the fezcode.studio "Daylight" design
(see `D:\Workhammer\fezcode.studio\landing\DESIGN.md`) and fezcodex's Studio theme. Components are
copied into projects as source by the `sunroom` CLI (or `npx shadcn add <url>`).

## Layout

| Path | What |
| --- | --- |
| `registry/ui/<name>.tsx` | The component. What gets copied into a project. |
| `registry/meta/<name>.json` | Registry entry: name, type, title, description, category, dependencies, registryDependencies, files. |
| `registry/demos/<name>.tsx` | `export default function <Name>Demo()`: the docs example. Realistic copy. |
| `registry/tests/<name>.test.tsx` | Vitest + Testing Library tests, including an axe check of the demo. |
| `registry/lib/utils.ts`, `registry/styles/sunroom.css` | `cn()` and the theme. |
| `scripts/` | `build-registry.mjs` (writes `public/r/*.json`), `check-registry.mjs`. |
| `cli/index.mjs` | The `sunroom` CLI. |
| `www/` | Docs site; discovers components from the registry automatically. |
| `e2e/` | End-to-end test: fresh app, CLI install, build, browser. |

## Component conventions (follow exactly; read button.tsx, switch.tsx, dialog.tsx first)

- React 19 function components, TypeScript, `React.ComponentProps<...>` for props, no `forwardRef`.
- Every rendered part has `data-slot="<part>"` (e.g. `data-slot="card-header"`).
- Accessible primitives come from `radix-ui`: `import { Popover as PopoverPrimitive } from 'radix-ui';`.
- Variants with `class-variance-authority` when there are several looks; merge with `cn()` and put `className` last.
- Icons only from `@phosphor-icons/react`, always the `Icon`-suffixed names (`XIcon`, `CheckIcon`, `CaretDownIcon`).
- Imports use the project aliases exactly: `@/lib/utils`, `@/components/ui/<name>`, `@/hooks/<name>`. Never relative imports in `registry/ui`.
- Styling is Tailwind v4 classes with the theme's tokens only. No raw hex colours in components (Flow's palettes are the exception).
  - Surfaces: `bg-paper` (page), `bg-panel` (white cards, menus, dialogs), `bg-sunken`, `bg-wash` / `bg-wash-strong` (chips, quiet controls, hover).
  - Text: `text-ink`, `text-soft` (secondary), `text-on-ink` (on ink/accent).
  - Lines: `border-line`, or `shadow-[inset_0_0_0_1.5px_var(--line)]` for outlined controls.
  - App colours: `terra`, `sage`, `brass`/`brass-deep`, `indigo`, `blue`, each with `-tint` and `-ink` (text on tint). `danger`, `danger-tint`, `danger-ink` for errors only.
  - Accent (follows `data-accent` on an ancestor, sage by default): `bg-accent`, `bg-accent-tint`, `text-accent-ink`. Use accent for "on/selected/active" states.
  - Radii: `rounded-tile` (32px: tiles, dialogs), `rounded-card` (20px: cards, popovers, menus), `rounded-control` (14px: buttons, inputs), `rounded-small` (10px: small buttons, menu items), `rounded-full` (chips, pills, switches).
  - Type: `font-display` + `tracking-display` + `font-bold` for titles; Inter (`font-sans`) for everything else. No monospace labels, no all-caps, sentence case.
  - Shadows: `shadow-pop` (menus, popovers, toasts), `shadow-float` (dialogs, windows).
  - Motion: `ease-day` and the theme animations `animate-day-in`, `animate-day-out`, `animate-day-fade-in`, `animate-day-fade-out`, `animate-day-rise`, `animate-day-slide-in`, `animate-day-slide-out`, `animate-day-down`/`animate-day-up` (accordion), `animate-day-breathe` (skeletons). Radix state: `data-[state=open]:animate-day-in data-[state=closed]:animate-day-out`. Motion is slow and calm: nothing blinks or bounces.
  - Controls are 44px tall at the default size (`h-11`), 36px small (`h-9`).
  - Focus: rely on the theme's global `:focus-visible` outline (3px ink). Don't remove outlines.
- The feel: bright, rounded, soft; generous padding; quiet hierarchy; one colour per surface.

## Meta file

```json
{
  "name": "select",
  "type": "ui",
  "title": "Select",
  "description": "One sentence, plain, sentence case.",
  "category": "forms",
  "version": "1.0.1",
  "changelog": [
    { "version": "1.0.1", "date": "2026-12-12", "changes": ["What a user would notice, one line each."] },
    { "version": "1.0.0", "date": "2026-12-09", "changes": ["First release."] }
  ],
  "dependencies": ["radix-ui", "@phosphor-icons/react"],
  "registryDependencies": ["utils"],
  "files": ["ui/select.tsx"]
}
```

Categories: `sunroom` (signature pieces), `actions`, `forms`, `data`, `display`, `layout`, `overlays`, `navigation`, `feedback`, `blocks`.
`dependencies` must list exactly the npm packages the file imports (not react); `registryDependencies` exactly the
`@/components/ui/*` and `@/lib/utils` (as `utils`) it imports. `npm run test:registry` enforces this.

## Versions

Every registry item (component, block, theme, utils) has its own semver `version` and a `changelog`, newest first.
When you change an item's files, bump its version and add an entry at the top of its changelog, dated today:

- **patch** (1.0.1): fixes and visual polish;
- **minor** (1.1.0): new props, parts or variants that don't break existing use;
- **major** (2.0.0): anything that breaks existing use: renamed or removed props, parts or data-slots, or defaults
  that change behaviour.

Changelog lines say what a user would notice, in plain sentence case; not refactors. Demos and tests need no bump.
`registry/versions.lock.json` records each item's version and a hash of its files; `npm run build:registry` updates
it and `npm run test:registry` fails when an item's files changed but its version didn't (against the lock as last
committed, so one bump covers any number of edits before the commit). A new item starts at 1.0.0 with
`"changes": ["First release."]`.

The CLI's own version (root `package.json`) is separate: bump it only when `cli/` changes.

## Blocks

A block is a whole section or page built only from registry components: `registry/blocks/<name>.tsx` with a
default export `<Name>Block`, meta `"type": "block"`, `"category": "blocks"`, `"files": ["blocks/<name>.tsx"]`, and a
test in `registry/tests/<name>.test.tsx` (no separate demo: the block is its own demo). Its `registryDependencies`
list every registry component it imports. Blocks are responsive (the docs preview them at desktop, tablet and phone
widths in an iframe), use realistic copy, and must not overflow horizontally at 390px. The CLI installs them into
`src/components/blocks/`.

## Tests

`registry/tests/<name>.test.tsx`: import from `@/components/ui/<name>` and `@/demos/<name>`; use `screen` queries by role
and accessible name, `userEvent` for interaction (click and keyboard), and end with
`await expectAccessible(container)` (from `'../../test/a11y'`) on the demo (or on the open overlay). Globals
(`describe`, `it`, `expect`, `vi`) are available. jsdom has stubs for ResizeObserver, IntersectionObserver,
matchMedia, scrollIntoView and pointer capture (`test/setup.ts`).

## Checks

`npm run check` (typecheck, unit tests, registry build and check) and `npm run test:e2e`.
