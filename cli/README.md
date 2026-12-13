# sunroom

The CLI for [Sunroom](https://fezcode.com/sunroom/): React components that are bright, rounded and
soft, built on Radix and Tailwind v4. It works like shadcn/ui. The CLI copies each component's source
into your project, and from then on it's your code to change.

It is one file with no dependencies. Run it with npx.

## Use it

In a React project with Tailwind v4 set up (for Vite: `@tailwindcss/vite`):

```bash
npx sunroom init                     # theme, cn(), fonts; wires the theme into your CSS
npx sunroom add button dialog select # each component brings what it depends on
npx sunroom add --all                # every component; add --blocks for the page blocks too
npx sunroom list                     # what's available, by category
```

Imports are rewritten to your `@/` alias if your tsconfig has one, otherwise to relative paths, so
no alias setup is needed.

## Updates

Every component has its own version and changelog. The CLI remembers what it installed in
`sunroom.json`, so `sunroom outdated` can list what has a newer version, what changed, and whether you
edited your copy. Running `add` again updates files you never edited; files you edited are skipped
unless you pass `--overwrite`, so look at `sunroom add <name> --diff` first.

Upgrading from 0.1: components installed by 0.1 have no record, so `outdated` compares them with the
registry and lists the ones that differ as "version unknown". `add` treats those as possibly edited:
check them with `--diff`, then use `--overwrite`. From then on they are recorded.

## Commands

| Command | What it does |
| --- | --- |
| `sunroom init` | Writes `sunroom.json`, adds the theme and `cn()`, imports the theme after Tailwind and installs the fonts. |
| `sunroom add <name...>` | Copies components in, with everything they depend on, and installs their npm packages. |
| `sunroom add --all` | Every component. Add `--blocks` for whole pages too. |
| `sunroom list` | Shows what the registry offers, with versions. |
| `sunroom outdated` | Lists installed items with newer versions, what changed, and whether you edited them. Writes nothing. |

## Flags

| Flag | Meaning |
| --- | --- |
| `--registry <url\|dir>` | Where components come from (`init`). A URL or a local folder. |
| `--overwrite` | Replace files you have changed. Without it, edited files are skipped. |
| `--dry-run` | Show what would be written and installed, change nothing. |
| `--diff` | With `add`: show how your copies differ from the registry, change nothing. |
| `--no-install` | Write files but leave package installs to you. |
| `--yes` | Replace the settings in an existing `sunroom.json` (`init`); what you installed is kept. |
| `--cwd <dir>` | Run in another folder. |

Components are fetched from `https://fezcode.com/sunroom/r` unless `sunroom.json` or the
`SUNROOM_REGISTRY` environment variable says otherwise.

## More

- Docs, with a live preview of every component: https://fezcode.com/sunroom/
- Source: https://github.com/fezcode/sunroom
- With the shadcn CLI instead: `npx shadcn@latest add https://fezcode.com/sunroom/r/button.json`
