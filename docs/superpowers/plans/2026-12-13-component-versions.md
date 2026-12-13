# Component Versions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every registry item gets a version and changelog, the check enforces bumps, the CLI records installs and reports `outdated` / `--diff`, and the docs show versions and a changelog page.

**Architecture:** Versions live in `registry/meta/*.json`; a pure module `scripts/versions.mjs` hashes items and validates them against a committed lock (`registry/versions.lock.json`, baseline = the lock in git `HEAD`). The registry JSON carries `meta.version`/`meta.changelog`. The single-file CLI records `installed` in `sunroom.json`, updates unedited files safely, and adds `outdated` and `add --diff`. The docs read versions straight from the meta files.

**Tech Stack:** Node ≥18 ESM scripts, the dependency-free CLI (`cli/index.mjs`), Vitest, React 19 + Vite docs site, Puppeteer docs test.

**Spec:** `docs/superpowers/specs/2026-12-12-component-versions-design.md`

## Global Constraints

- The CLI stays one file with no npm dependencies (only `node:` built-ins), `engines.node >= 18`.
- Versions go only in the registry JSON's `meta` field; `npx shadcn add <url>` must keep working.
- Never overwrite a file the user edited unless `--overwrite` is given.
- Changelog lines describe what a user would notice, in plain sentence-case English.
- Semver: patch = fixes and visual polish; minor = new props/parts/variants that don't break use; major = breaking (renamed/removed props, parts or data-slots, behaviour-changing defaults).
- Starting history: every item `1.0.0` dated `2026-12-09`, changes `["First release."]`; `sidebar` and `marquee` additionally `1.0.1` dated `2026-12-12`.
- Hashes are sha256 hex of content with `\r\n` normalised to `\n`, both in the registry scripts and in the CLI.
- `sunroom outdated` never writes; exits 1 when anything is behind or unknown, else 0.
- CLI version becomes `0.2.0`. Release order: push (registry deploys), then the owner runs `npm run publish:cli`.

## Review Focus

1. **CRLF checkouts:** a user's git turns installed files into CRLF; they must still count as unedited (CLI normalises before hashing). Test in Task 2.
2. **Deleted installed file:** `outdated` reports it as "missing" without crashing; `add` writes it again. Test in Task 3.
3. **Item gone from the registry, or a registry without versions:** `outdated` says "not in the registry" / "no version information" instead of failing. Test in Task 3.
4. **`--dry-run` and `--diff` write nothing,** including `sunroom.json`. Tests in Tasks 2 and 4.
5. **Bump once, keep editing:** after bumping, more edits before the commit don't demand another bump. Test in Task 1.

---

### Task 1: Versions, lock and bump check in the registry

**Files:**
- Create: `scripts/versions.mjs`, `registry/versions.lock.json` (generated), `test/versions.test.ts`
- Modify: `scripts/build-registry.mjs` (write meta + lock), `scripts/check-registry.mjs` (run checks), all 77 `registry/meta/*.json`

**Interfaces:**
- Produces (`scripts/versions.mjs`):
  - `type Entry = { version: string; date: string; changes: string[] }`
  - `type Lock = Record<string, { version: string; hash: string }>`
  - `hashItem(item, root): string`: sha256 hex over the item's `files` in order, each normalised to `\n`, joined with `"\n\0\n"`.
  - `readBaseline(root): Lock | null`: `git show HEAD:registry/versions.lock.json` parsed; `null` when git fails or the file isn't committed.
  - `nextLock(items, hashes: Record<string,string>, baseline: Lock | null): Lock`: for each item, if `baseline?.[name]?.version === item.version` keep the baseline entry; otherwise `{ version: item.version, hash: hashes[name] }`. Keys sorted.
  - `checkVersions(items, hashes, baseline: Lock | null, working: Lock): string[]`: problem strings, each prefixed `"<name>: "`.
  - `compareVersions(a: string, b: string): number`: negative/0/positive; for `x.y.z` only.
- Registry JSON: `public/r/<name>.json` `meta = { category, version, changelog }`; `public/r/registry.json` items' `meta = { category, version }`.

- [ ] **Step 1: Write failing tests in `test/versions.test.ts`** (import from `'../scripts/versions.mjs'`; synthetic items like `{ name: 'a', version: '1.0.1', changelog: [{ version: '1.0.1', date: '2026-12-12', changes: ['Fix.'] }, { version: '1.0.0', date: '2026-12-09', changes: ['First release.'] }] }`):
  - `it('accepts an unchanged item')`: hash equals baseline hash, same version → `[]`.
  - `it('asks for a bump when files changed but the version did not')`: baseline `{a:{version:'1.0.1',hash:'old'}}`, hashes `{a:'new'}` → one problem containing `"a: changed: bump its version and add a changelog entry"`.
  - `it('lets you keep editing after one bump')`: baseline version `1.0.0`, item `1.0.1`, working lock `{a:{version:'1.0.1',hash:'h2'}}`, hashes `{a:'h2'}` → `[]`; and `nextLock` with hashes `{a:'h3'}` returns `{a:{version:'1.0.1',hash:'h3'}}`.
  - `it('rejects a version that went down')` → problem contains `"version went down"`.
  - `it('validates the changelog')`: bad semver `"1.0"`, empty changelog, first entry ≠ version, entries not strictly descending, date `"12/12/2026"`, empty `changes` → one problem each.
  - `it('reports a stale lock')`: version ≠ baseline and `working[a].hash !== hashes.a` → problem contains `"run npm run build:registry"`.
  - `it('treats no baseline as nothing to compare')`: baseline `null` → only changelog/lock-staleness checks apply.
- [ ] **Step 2:** Run `npx vitest run test/versions.test.ts`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement `scripts/versions.mjs`** with the signatures above (`node:crypto`, `node:child_process` `execFileSync('git', ['show', 'HEAD:registry/versions.lock.json'], { cwd: root, stdio: ['ignore','pipe','ignore'] })`).
- [ ] **Step 4:** Run `npx vitest run test/versions.test.ts`. Expected: PASS.
- [ ] **Step 5: Add versions to every meta file** with a one-off node script (not committed): insert `"version"` and `"changelog"` after `"category"`, using the starting history from Global Constraints. Sidebar 1.0.1 change: `"Menu labels no longer cut off the bottoms of letters like g and y."`; marquee 1.0.1: `"Words no longer lose the bottoms of letters like g and y under the fade."`.
- [ ] **Step 6: Wire the scripts.** `build-registry.mjs` adds `version`/`changelog` to `meta` as in Interfaces, computes hashes, and writes `registry/versions.lock.json` from `nextLock(items, hashes, readBaseline(root))` (pretty JSON, trailing newline). `check-registry.mjs` reads the working lock and pushes `checkVersions(...)` results into `problems`.
- [ ] **Step 7:** Run `npm run build:registry && npm run test:registry`. Expected: `registry check: 77 items OK`; `registry/versions.lock.json` has 77 entries, sidebar and marquee at `1.0.1`.
- [ ] **Step 8: Commit** `scripts/versions.mjs scripts/build-registry.mjs scripts/check-registry.mjs registry/meta registry/versions.lock.json test/versions.test.ts` — "Give every registry item a version and changelog, and enforce bumps".
- [ ] **Step 9: Prove the guard against the committed lock:** append `// x` to `registry/ui/badge.tsx`, run `npm run build:registry && npm run test:registry` → FAIL with `badge: changed: bump its version and add a changelog entry`; then `git checkout registry/ui/badge.tsx` and rerun → OK.

### Task 2: CLI records installs and updates unedited files safely

**Files:**
- Modify: `cli/index.mjs` (`addItems`, `init`, `add`, `list`, new helpers)
- Test: `test/cli.test.ts`

**Interfaces:**
- Consumes: registry items with optional `meta.version`.
- Produces (inside `cli/index.mjs`):
  - `hashText(text: string): string`: sha256 hex of `text.replace(/\r\n/g, '\n')`.
  - `cfg.installed: Record<string, { version?: string; files: Record<string /* target, posix */, string /* hash */> }>`.
  - `saveConfig(cwd, cfg): void`: writes `sunroom.json` (2-space JSON + newline).
  - `planFile(cfg, file, cwd, recorded?: string): { target, content, action: 'same' | 'new' | 'update' | 'overwrite' | 'skip' }`, used by `addItems` and by Task 4's `--diff`. `update` = exists, differs, and current hash === recorded; `overwrite` = differs, not recorded-clean, `--overwrite` given; `skip` otherwise.
- Test helper (in `test/cli.test.ts`): `registryCopy(edit?: (dir: string) => void): string` copies `public/r` to a temp dir and lets a test rewrite item JSON (e.g. bump `sidebar` to `1.0.2` with changed content and a new changelog entry).

- [ ] **Step 1: Write failing tests:**
  - `it('records what add installs')`: after `init` + `add sidebar`, `sunroom.json.installed.sidebar.version === '1.0.1'` and `installed.sidebar.files['src/components/ui/sidebar.tsx']` equals sha256 of the file; `installed.button` exists (dependency).
  - `it('updates an unedited file without --overwrite')`: install from `public/r`, point `sunroom.json.registry` at a `registryCopy` with sidebar `1.0.2`, `add sidebar` → output matches `/update.*sidebar.*1\.0\.1.*1\.0\.2/`, file content equals new content, record version `1.0.2`.
  - `it('skips an edited file and keeps its record')`: same, but edit the file first → output contains `skip` and `--diff`; file unchanged; record still `1.0.1`.
  - `it('treats CRLF copies as unedited')`: rewrite the installed file with `\r\n` line endings, then update as above → updated.
  - `it('dry-run writes nothing, not even sunroom.json')`: `add sidebar --dry-run` → `sunroom.json` byte-identical before and after.
  - `it('init again keeps the record and respects edits')`: `add button`, edit `src/styles/sunroom.css`, `init --yes --registry <dir>` → `installed.button` kept, edited css unchanged, output contains `skip`.
  - `it('list shows versions')`: `list` output contains `sidebar` followed by `1.0.1` on the same line.
- [ ] **Step 2:** Run `npx vitest run test/cli.test.ts`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.** `addItems` uses `planFile`; writes for `new`/`update`/`overwrite`; prints `update <name> <old> -> <new>` once per updated item; sets `cfg.installed[name] = { version: item.meta?.version, files }` only when every file of the item ended `same`/`new`/`update`/`overwrite`; callers call `saveConfig` unless `--dry-run`. `init`: if `sunroom.json` exists, require `--yes`/`--overwrite` as today, then merge `{ ...old, ...newSettings, installed: old.installed ?? {} }`; drop the forced `overwrite: true` for theme/utils. `list` prints the version after the name.
- [ ] **Step 4:** Run `npx vitest run test/cli.test.ts`. Expected: all PASS (old tests too).
- [ ] **Step 5: Commit** `cli/index.mjs test/cli.test.ts` — "CLI: record installed versions and update unedited files safely".

### Task 3: `sunroom outdated`

**Files:**
- Modify: `cli/index.mjs` (new `outdated(cwd)`, help text, command switch)
- Test: `test/cli.test.ts`

**Interfaces:**
- Consumes: `cfg.installed`, `hashText`, `targetFor`, `rewriteImports`, `readRegistry`, `planFile`.
- Produces: `compareVersions(a, b): number | null` in the CLI (`null` when either isn't `x.y.z`).

Output per outdated item: `sidebar  1.0.1 -> 1.0.2  (edited)` then the changelog lines of every entry newer than the installed version, each `    1.0.2: <change>`. Then `Update with: sunroom add sidebar marquee`; when any are edited, a line saying edited items are skipped by `add` and to compare with `sunroom add <name> --diff` before `--overwrite`. When nothing is behind: `Everything is up to date (N items).`

- [ ] **Step 1: Write failing tests:**
  - `it('outdated lists newer versions with what changed')`: install sidebar, switch registry to a copy with sidebar `1.0.2` (`changes: ['Wider rail.']`) → exit code 1, output contains `1.0.1 -> 1.0.2`, `Wider rail.`, `sunroom add sidebar`.
  - `it('outdated marks edited copies')`: as above with the file edited → output contains `edited`.
  - `it('outdated is quiet and exits 0 when current')` → exit 0, contains `up to date`.
  - `it('outdated reports missing files and removed items')`: delete the installed file → contains `missing`; add `installed.ghost = { version: '1.0.0', files: {} }` → contains `ghost` and `not in the registry`; exit 1.
  - `it('outdated copes with a registry without versions')`: registry copy with `meta.version` deleted from sidebar → contains `no version information`.
  - `it('outdated handles projects from before versions')`: remove `installed` from `sunroom.json`, edit `button.tsx` → button listed as `version unknown`, sidebar not listed; `sunroom.json` unchanged.
  - `it('outdated never writes')`: `sunroom.json` byte-identical after every case above (assert in each).
- [ ] **Step 2:** Run `npx vitest run test/cli.test.ts`. Expected: new tests FAIL.
- [ ] **Step 3: Implement `outdated(cwd)`** per the output above. Without `installed`, read `registry.json`, compute each item's targets with `targetFor` from the index entries, fetch only items whose targets all exist, and compare rewritten content.
- [ ] **Step 4:** Run `npx vitest run test/cli.test.ts`. Expected: all PASS.
- [ ] **Step 5: Commit** — "CLI: add sunroom outdated".

### Task 4: `sunroom add <name...> --diff`

**Files:**
- Modify: `cli/index.mjs` (`diffLines`, `formatDiff`, `add`)
- Test: `test/cli.test.ts`

**Interfaces:**
- Produces: `diffLines(a: string[], b: string[]): { op: ' ' | '-' | '+'; line: string }[]` (LCS table; if `a.length * b.length > 4_000_000` return all `-` then all `+`), `formatDiff(target: string, version: string | undefined, ops): string` (unified hunks with 3 lines of context, headers `--- <target> (yours)` and `+++ <target> (registry <version>)`, `@@ -l,n +l,n @@` hunk lines).

- [ ] **Step 1: Write failing tests:**
  - `it('--diff shows how your copy differs and writes nothing')`: install sidebar, change one line in it → `add sidebar --diff` prints (ANSI stripped) `--- src/components/ui/sidebar.tsx (yours)`, a `-` line with the edit and a `+` line with the original; file and `sunroom.json` unchanged; nothing installed.
  - `it('--diff says when a copy is identical or not installed')`: identical → contains `no differences`; for `add dialog --diff` in a project without it → contains `not installed`.
- [ ] **Step 2:** Run `npx vitest run test/cli.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** In `add`, when `args.diff`: resolve items, `planFile` each file, print `formatDiff` for differing files, skip install and `saveConfig`. Add `--diff` to the help text.
- [ ] **Step 4:** Run `npx vitest run test/cli.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit** — "CLI: add --diff".

### Task 5: Versions and changelog in the docs

**Files:**
- Modify: `www/src/catalog.ts` (Meta type, `changelogByDate`, `formatDate`), `www/src/docs/pages.tsx` (ComponentPage, BlockPage, CliPage, new ChangelogPage), `www/src/docs/layout.tsx` (GUIDES, header link, badge), `www/src/App.tsx` (route), `www/src/site.ts` (`CLI_VERSION`), `www/vite.config.ts`, `e2e/docs.mjs`

**Interfaces:**
- Consumes: `version`, `changelog` from meta files.
- Produces: `Meta.version: string`, `Meta.changelog: { version: string; date: string; changes: string[] }[]`; `changelogByDate(): { date: string; entries: { item: Meta; version: string; changes: string[] }[] }[]` (newest date first; items A to Z within a date); `formatDate(iso: string): string` → `"12 Dec 2026"`; `CLI_VERSION: string` from root `package.json` (via a Vite `define` or JSON import; builder's choice).

- [ ] **Step 1: Extend `e2e/docs.mjs` first:** add `'docs/changelog'` to `routes`; for every `components/*` and `blocks/*` route, a problem unless the page header contains text matching `/\bv\d+\.\d+\.\d+\b/` and an element `#changelog` exists; for `docs/changelog`, a problem unless it links to `#/components/sidebar` and contains `1.0.1`.
- [ ] **Step 2:** Run `npm run test:docs`. Expected: FAIL on those checks.
- [ ] **Step 3: Implement.** Component and block pages: a `Badge variant="light"` `v{version}` in the header's badge row (blocks get the row) and the text `Updated {formatDate(changelog[0].date)}`; a `Section id="changelog" title="Changelog"` last, listing each entry (version, date, its lines); component toc gains `['changelog', 'Changelog']`. `ChangelogPage` at `docs/changelog`: PageHeader "Changelog", description "What changed in each component, newest first. The CLI's own version is v{CLI_VERSION}."; one section per date, each line `<a href="#/components|blocks/<name>">{title}</a> {version}: {change}`. GUIDES gets `['docs/changelog', 'Changelog']` after CLI; the header links gain Changelog; the header badge shows `v{CLI_VERSION}`. CliPage: rows for `sunroom outdated` ("List installed items with newer versions, what changed, and whether you edited them.") and `sunroom add <name> --diff` ("Show how your copy differs from the registry. Writes nothing."); the config sample gains an `installed` example; a paragraph explaining that `add` updates files you never edited and skips edited ones.
- [ ] **Step 4:** Run `npx tsc --noEmit -p tsconfig.json && npm run test:docs`. Expected: `docs: 82 pages OK`.
- [ ] **Step 5: Commit** — "Docs: versions, changelogs and a changelog page".

### Task 6: Instructions, version 0.2.0, full verification and release

**Files:**
- Modify: `AGENTS.md`, `README.md`, `cli/README.md`, `package.json` (+ `package-lock.json`)

- [ ] **Step 1: Write the docs.** AGENTS.md: a "Versions" section with the semver rules from Global Constraints, "changing an item's files means bumping its version and adding a changelog entry at the top; `npm run test:registry` enforces it; demos and tests need no bump", and the meta example gains `version`/`changelog`. README.md: a short "Versions" section (per-item versions, `sunroom outdated`, `--diff`, the changelog page). cli/README.md: `outdated` and `--diff` in the tables, and how updates treat edited files.
- [ ] **Step 2:** Set `package.json` version to `0.2.0` and run `npm install --package-lock-only --ignore-scripts`.
- [ ] **Step 3:** Run `npm run check && npm run test:docs && npm run test:e2e`. Expected: all pass.
- [ ] **Step 4: Commit and push** — "Release CLI 0.2.0 with component versions"; watch the Pages run (`gh run watch`), then confirm `https://fezcode.com/sunroom/r/sidebar.json` has `meta.version` `1.0.1`.
- [ ] **Step 5:** `npm run build:site` and hand over: the owner runs `npm publish ./dist/sunroom.tgz` and approves on npmjs.com. Then verify `npm view sunroom version` is `0.2.0` and `npx sunroom@latest outdated` runs in a scratch project.
