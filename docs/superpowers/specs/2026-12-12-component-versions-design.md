# Component versions

Date: 2026-12-12. Status: approved 2026-12-13.

Calls made by Claude while writing this (the user chose the approach, not these details): the lock baseline
is the committed lock; `outdated` is read-only and exits 1 when something is behind; `init` keeps the record
and follows the safe-update rules; the record lives in `sunroom.json`; the registry deploys before the CLI
is published.

## Why

Sunroom copies components into people's projects as source. Today a component has no version, and the CLI
doesn't record what it installed, so when a component gets a fix (like the 2026-12-12 sidebar descender fix)
nobody who already has it finds out. The CLI's npm version only describes the CLI, not the components.

The goal: every component (and block, theme, util) has its own version and a short history; the docs show
them; and the CLI can tell a user which of their components are behind, what changed, and whether they
edited their copy.

## Goals

- Each registry item has a semver version and a changelog of short, user-facing lines.
- A component file can't change without its version going up (the check fails otherwise).
- The docs show each item's version and history, plus one changelog page for everything.
- The CLI records what it installs, and `sunroom outdated` reports what's behind.
- Updating an item you never edited is safe and needs no `--overwrite`.
- `sunroom add <name> --diff` shows how your copy differs from the registry before you replace it.

## Non-goals

- Installing old versions (`add sidebar@1.0.0`). Old file contents are not kept or served.
- Automatic updates or a background check. The user runs `outdated` when they choose.
- Version ranges or dependency solving between items. A component that depends on `button` gets
  whatever `button` is current, as now.

## Anti-goals

- Breaking `npx shadcn add <url>`. Versions ride in the registry JSON's free-form `meta` field only.
- Ever overwriting a file the user edited without `--overwrite`.
- Changelog noise: entries describe what a user would notice, not refactors.

## Approaches considered

1. **Like shadcn:** one dated project changelog and an `add --diff` flag, no versions. Lightest, but users
   still only learn about fixes by reading the changelog.
2. **Per-item versions, a changelog per item, a CLI record and `outdated` (chosen).** Adds what shadcn lacks:
   the CLI can say "your sidebar is 1.0.0, 1.0.1 fixes clipped labels, and you haven't edited it".
3. **Same plus pinning** (`add x@1.0.0`). Needs every old version served forever; little value for code
   people own and edit.

The user chose 2.

## Design

### Versions and changelog (registry)

Each `registry/meta/<name>.json` gains:

```json
"version": "1.0.1",
"changelog": [
  { "version": "1.0.1", "date": "2026-12-12", "changes": ["Labels no longer cut off letters like g and y."] },
  { "version": "1.0.0", "date": "2026-12-09", "changes": ["First release."] }
]
```

- Newest first. The first entry's `version` equals `version`. Dates are ISO `YYYY-MM-DD`.
- Semver meaning, written into AGENTS.md: **patch** for fixes and visual polish, **minor** for new props,
  parts or variants that don't break existing use, **major** for anything that breaks existing use
  (renamed or removed props, parts or data-slots, changed defaults that change behaviour).
- Starting point: every item is `1.0.0` dated 2026-12-09 (the first commit). `sidebar` and `marquee` are
  `1.0.1` dated 2026-12-12 for the descender fixes.

### Bump enforcement

A committed `registry/versions.lock.json` maps each item to `{ version, hash }`, where `hash` is the
sha256 of its files' contents (in `files` order, line endings normalised to `\n`).

- A version counts as released once the lock is committed. The baseline is the lock in git's `HEAD`
  (`git show HEAD:registry/versions.lock.json`; if there is no git or no committed lock, the working lock).
- `npm run build:registry` writes the working lock: for an item whose version differs from the baseline it
  stores the current version and hash, and keeps refreshing that hash on every build, so you can bump once
  and keep editing before you commit. New items are added the same way.
- `npm run test:registry` fails when an item's hash differs from the baseline but its version is the same as
  the baseline's, with "sidebar changed: bump its version and add a changelog entry". It also fails when the version isn't
  semver, when the changelog is empty or out of order, when the first entry doesn't match `version`, or when
  a version went down.
- Only the item's own files count. A demo or test change needs no bump.

### Registry JSON

- `public/r/<name>.json`: `meta` becomes `{ category, version, changelog }`.
- `public/r/registry.json`: each item's `meta` becomes `{ category, version }` (no changelog, to keep the
  index small).

### CLI

- **Record.** `add` and `init` write an `installed` map into `sunroom.json`:
  `"installed": { "sidebar": { "version": "1.0.1", "files": { "src/components/ui/sidebar.tsx": "<sha256>" } } }`.
  The hash is of the content as written (after import rewriting), so it matches the user's file exactly
  until they edit it. Entries are added when a file is written or found identical; skipped files keep their
  old entry.
- **Safe updates.** When `add` meets an existing file that differs from the registry: if its current hash
  equals the recorded hash, the user never edited it, so it is replaced without `--overwrite` and reported
  as `update sidebar 1.0.0 -> 1.0.1`. Otherwise it is skipped as now, with a hint to use `--diff` or
  `--overwrite`.
- **`sunroom outdated`.** For each item in `installed`, fetch its registry JSON and print the items whose
  registry version is newer: name, installed and latest version, the changelog lines in between, and
  "edited" when any of its files no longer match the recorded hash. Ends with the command to update
  (`sunroom add sidebar marquee`). Exits 1 when anything is outdated (like `npm outdated`), 0 otherwise.
- **`outdated` never writes.** It is a read-only report.
- **Projects from before this change** have no `installed` map. `outdated` then looks at every registry item
  whose target files exist in the project: if a file matches the registry exactly it is reported as current;
  otherwise it is listed as "version unknown, differs from latest". The first `add` after upgrading the CLI
  records whatever it writes (including files it finds already identical).
- **Registries without versions** (an old deployment, or someone else's shadcn-style registry): items with no
  `meta.version` are recorded without a version and `outdated` reports them as "no version information";
  everything else still works.
- **`init` again.** Re-running `init` keeps the `installed` map and any other keys in `sunroom.json`
  (`--yes` only allows replacing the settings), and installs `theme` and `utils` through the same safe-update
  rules as `add`: an edited `sunroom.css` or `utils.ts` is skipped unless `--overwrite` is given.
- **`add <name...> --diff`.** Writes nothing; for each file that differs from the registry version (after
  import rewriting), prints a unified diff with a few lines of context. A small line diff (LCS) inside the
  CLI keeps it dependency-free.
- **`list`** shows each item's version.
- The CLI becomes 0.2.0.

### Release order

1. Commit and push: the Pages workflow (which runs `npm run check`) deploys the registry with versions.
2. Then publish CLI 0.2.0 with `npm run publish:cli`. The owner runs this, because npm asks for two-factor
   approval. Publishing before the registry is live would make `outdated` report "no version information"
   for everything.

### Docs site

- **Component and block pages:** the version as a small badge by the title ("v1.0.1"), with "Updated
  12 Dec 2026" from the newest entry. A "Changelog" section at the end of the page (also in "On this page")
  lists every entry.
- **Changelog page** (`#/docs/changelog`, under Getting started): every item's entries merged, newest first,
  grouped by date; each line names the item and links to its page. Also linked from the header.
- **CLI page:** documents `outdated`, `--diff` and the `installed` record, and shows the CLI version.
- **Header badge:** shows the CLI version from `package.json` instead of the hard-coded "v0.1".

### Tests

- check-registry: a changed file without a bump fails; a bump with a matching changelog passes.
- CLI: `installed` is written; `outdated` reports a newer version and "edited"; an unedited outdated file
  updates without `--overwrite`; an edited one is skipped; `--diff` prints a diff and writes nothing; a
  project with no `installed` map is handled.
- Docs: the existing page test covers the new changelog page; component pages show a version.

### Instructions

AGENTS.md: when you change an item's files, bump its version by the rules above and add a changelog entry;
`npm run test:registry` enforces it. README: a short "Versions" section.

## Left to the builder

- Exact wording and layout of CLI output and of the docs badge and changelog section, within the existing
  style.
- How the LCS diff is implemented, as long as the CLI stays a single dependency-free file.
- Whether the lock-file update lives in build-registry or a small helper it calls.
