#!/usr/bin/env node
// sunroom: copy Sunroom components into your project, shadcn-style.
//
//   sunroom init [--registry <url|dir>] [--yes] [--no-install]
//   sunroom add <name...> | --all [--blocks] [--overwrite] [--dry-run] [--no-install] [--diff]
//   sunroom list
//   sunroom outdated
//
// Components are copied as source you own. Imports are rewritten to your
// project's "@/" alias if it has one, otherwise to relative paths.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';

const CONFIG = 'sunroom.json';
const DEFAULT_REGISTRY = process.env.SUNROOM_REGISTRY || 'https://fezcode.com/sunroom/r';

const c = {
  dim: (s) => `\x1b[2m${s}\x1b[0m`,
  bold: (s) => `\x1b[1m${s}\x1b[0m`,
  green: (s) => `\x1b[32m${s}\x1b[0m`,
  yellow: (s) => `\x1b[33m${s}\x1b[0m`,
  red: (s) => `\x1b[31m${s}\x1b[0m`,
};
const say = (...a) => console.log(...a);
const fail = (msg) => {
  console.error(c.red('sunroom: ') + msg);
  process.exit(1);
};

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const [k, v] = a.slice(2).split('=');
      if (v !== undefined) args[k] = v;
      else if (['registry', 'cwd'].includes(k)) args[k] = argv[++i];
      else args[k] = true;
    } else args._.push(a);
  }
  return args;
}

// ------------------------------------------------------------------ registry
/** Reads registry JSON from a URL or a local directory. */
async function readRegistry(source, name) {
  const file = `${name}.json`;
  if (/^https?:\/\//.test(source)) {
    const url = `${source.replace(/\/$/, '')}/${file}`;
    let res;
    try {
      res = await fetch(url);
    } catch (e) {
      fail(`cannot reach the registry at ${url} (${e.message})`);
    }
    if (res.status === 404) return null;
    if (!res.ok) fail(`${url}: ${res.status} ${res.statusText}`);
    return res.json();
  }
  const abs = path.resolve(source, file);
  if (!fs.existsSync(abs)) return null;
  return JSON.parse(fs.readFileSync(abs, 'utf8'));
}

/** A dependency may be a name or a URL ending in /<name>.json; resolve against our registry either way. */
const depName = (d) => (/\.json$/.test(d) ? path.posix.basename(new URL(d, 'http://x/').pathname, '.json') : d);

/** Items in install order: dependencies first, each once. */
async function resolve(source, names) {
  const seen = new Map();
  const order = [];
  async function visit(name, from) {
    if (seen.has(name)) return;
    seen.set(name, true);
    const item = await readRegistry(source, name);
    if (!item) fail(`no component called "${name}"${from ? ` (needed by ${from})` : ''}. Run "sunroom list".`);
    for (const d of item.registryDependencies || []) await visit(depName(d), name);
    order.push(item);
  }
  for (const n of names) await visit(n);
  return order;
}

// ------------------------------------------------------------------ project
function readJSON(file) {
  try {
    // tsconfig files may contain comments and trailing commas.
    const text = fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\/|(^|[^:"'])\/\/.*$/gm, '$1').replace(/,(\s*[}\]])/g, '$1');
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function detectAlias(cwd) {
  for (const f of ['tsconfig.json', 'tsconfig.app.json', 'jsconfig.json']) {
    const cfg = readJSON(path.join(cwd, f));
    const paths = cfg?.compilerOptions?.paths;
    if (paths && paths['@/*']) return true;
  }
  return false;
}

function detectPackageManager(cwd) {
  if (fs.existsSync(path.join(cwd, 'pnpm-lock.yaml'))) return 'pnpm';
  if (fs.existsSync(path.join(cwd, 'yarn.lock'))) return 'yarn';
  if (fs.existsSync(path.join(cwd, 'bun.lockb')) || fs.existsSync(path.join(cwd, 'bun.lock'))) return 'bun';
  return 'npm';
}

/** sha256 of a file's text, line endings normalised (a CRLF checkout is not an edit). */
const hashText = (text) => crypto.createHash('sha256').update(text.replace(/\r\n/g, '\n')).digest('hex');

function saveConfig(cwd, cfg) {
  fs.writeFileSync(path.join(cwd, CONFIG), JSON.stringify(cfg, null, 2) + '\n');
}

function loadConfig(cwd) {
  const file = path.join(cwd, CONFIG);
  if (!fs.existsSync(file)) fail(`no ${CONFIG} here. Run "sunroom init" first.`);
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

/** Where a registry file goes in this project. */
function targetFor(cfg, file) {
  const base = path.posix.basename(file.path);
  switch (file.type) {
    case 'registry:ui':
      return path.posix.join(cfg.paths.components, base);
    case 'registry:lib':
      return path.posix.join(cfg.paths.lib, base);
    case 'registry:hook':
      return path.posix.join(cfg.paths.hooks, base);
    case 'registry:component':
      return path.posix.join(cfg.paths.blocks || path.posix.join(path.posix.dirname(cfg.paths.components), 'blocks'), base);
    default:
      if (file.target) return file.target.startsWith('src/styles/') ? path.posix.join(cfg.paths.styles, base) : file.target;
      return path.posix.join(cfg.paths.styles, base);
  }
}

/** Rewrite "@/components/ui/x", "@/lib/x", "@/hooks/x" for this project. */
function rewriteImports(cfg, content, target) {
  const dirs = { 'components/ui': cfg.paths.components, lib: cfg.paths.lib, hooks: cfg.paths.hooks };
  return content.replace(/(['"])@\/(components\/ui|lib|hooks)\/([^'"]+)\1/g, (_, q, kind, rest) => {
    const dest = path.posix.join(dirs[kind], rest);
    if (cfg.importStyle === 'alias' && dest.startsWith('src/')) return `${q}@/${dest.slice(4)}${q}`;
    let rel = path.posix.relative(path.posix.dirname(target), dest);
    if (!rel.startsWith('.')) rel = './' + rel;
    return `${q}${rel}${q}`;
  });
}

// npm package names (optionally scoped, optionally with a version range). The
// names come from the registry and, on Windows, reach a shell: anything else is
// refused rather than run.
const PACKAGE_NAME = /^(@[a-z0-9][a-z0-9._~-]*\/)?[a-z0-9][a-z0-9._~-]*(@[a-zA-Z0-9.^~=*+-]+)?$/;

function install(cwd, pkgs, args) {
  const unsafe = pkgs.filter((p) => !PACKAGE_NAME.test(p) || /[\s;&|`$<>"'%()!]/.test(p));
  if (unsafe.length) fail(`the registry asked to install something that is not a package name: ${unsafe.join(', ')}`);
  const pkg = readJSON(path.join(cwd, 'package.json')) || {};
  const have = { ...pkg.dependencies, ...pkg.devDependencies };
  const missing = [...new Set(pkgs)].filter((p) => !have[p]);
  if (!missing.length) return;
  if (args['no-install'] || args['dry-run']) {
    say(c.dim(`  would install: ${missing.join(' ')}`));
    return;
  }
  const pm = detectPackageManager(cwd);
  const verb = pm === 'npm' ? 'install' : 'add';
  say(c.dim(`  ${pm} ${verb} ${missing.join(' ')}`));
  const r = spawnSync(pm, [verb, ...missing], { cwd, stdio: 'inherit', shell: process.platform === 'win32' });
  if (r.status !== 0) fail(`${pm} ${verb} failed`);
}

/**
 * What installing one registry file would do. "update" means the file is
 * unchanged since sunroom wrote it (its hash matches the record), so it can be
 * replaced without --overwrite.
 */
function planFile(cfg, file, cwd, recorded, args = {}) {
  const target = targetFor(cfg, file);
  const abs = path.resolve(cwd, target);
  const rel = path.relative(path.resolve(cwd), abs);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) fail(`the registry asked to write ${target}, which is outside the project.`);
  const content = rewriteImports(cfg, file.content, target);
  if (!fs.existsSync(abs)) return { target, content, action: 'new' };
  const current = fs.readFileSync(abs, 'utf8');
  if (current.replace(/\r\n/g, '\n') === content) return { target, content, action: 'same' };
  if (recorded && hashText(current) === recorded) return { target, content, action: 'update' };
  return { target, content, action: args.overwrite ? 'overwrite' : 'skip', recorded: Boolean(recorded) };
}

// ------------------------------------------------------------------ diff
/** Line diff by longest common subsequence; very large inputs fall back to a full replace. */
function diffLines(a, b) {
  const n = a.length;
  const m = b.length;
  if (n * m > 4_000_000) return [...a.map((line) => ({ op: '-', line })), ...b.map((line) => ({ op: '+', line }))];
  // lcs[i * (m + 1) + j]: LCS length of a[i..] and b[j..].
  const lcs = new Uint32Array((n + 1) * (m + 1));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      lcs[i * (m + 1) + j] = a[i] === b[j] ? lcs[(i + 1) * (m + 1) + j + 1] + 1 : Math.max(lcs[(i + 1) * (m + 1) + j], lcs[i * (m + 1) + j + 1]);
  const ops = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) ops.push({ op: ' ', line: a[i++] }), j++;
    else if (lcs[(i + 1) * (m + 1) + j] >= lcs[i * (m + 1) + j + 1]) ops.push({ op: '-', line: a[i++] });
    else ops.push({ op: '+', line: b[j++] });
  }
  while (i < n) ops.push({ op: '-', line: a[i++] });
  while (j < m) ops.push({ op: '+', line: b[j++] });
  return ops;
}

/** Unified diff with 3 lines of context: yours (-) against the registry (+). */
function formatDiff(target, version, ops, context = 3) {
  const out = [c.bold(`--- ${target} (yours)`), c.bold(`+++ ${target} (registry${version ? ' ' + version : ''})`)];
  const changed = ops.map((o, k) => (o.op !== ' ' ? k : -1)).filter((k) => k >= 0);
  let k = 0;
  while (k < changed.length) {
    let start = Math.max(0, changed[k] - context);
    let end = changed[k];
    while (k + 1 < changed.length && changed[k + 1] - end <= context * 2 + 1) end = changed[++k];
    end = Math.min(ops.length - 1, end + context);
    k++;
    // Line numbers at the hunk's start.
    let oldLine = 1;
    let newLine = 1;
    for (let x = 0; x < start; x++) {
      if (ops[x].op !== '+') oldLine++;
      if (ops[x].op !== '-') newLine++;
    }
    const hunk = ops.slice(start, end + 1);
    const oldCount = hunk.filter((o) => o.op !== '+').length;
    const newCount = hunk.filter((o) => o.op !== '-').length;
    out.push(c.dim(`@@ -${oldLine},${oldCount} +${newLine},${newCount} @@`));
    for (const o of hunk) out.push(o.op === '-' ? c.red(`-${o.line}`) : o.op === '+' ? c.green(`+${o.line}`) : ` ${o.line}`);
  }
  return out.join('\n');
}

async function showDiff(cwd, cfg, names) {
  const items = await resolve(cfg.registry, names);
  for (const item of items) {
    for (const file of item.files) {
      const plan = planFile(cfg, file, cwd);
      if (plan.action === 'new') say(`  ${plan.target}: ${c.dim('not installed')}`);
      else if (plan.action === 'same') say(`  ${plan.target}: ${c.dim(`no differences (registry ${item.meta?.version ?? 'latest'})`)}`);
      else {
        const yours = fs.readFileSync(path.join(cwd, plan.target), 'utf8').replace(/\r\n/g, '\n');
        say(formatDiff(plan.target, item.meta?.version, diffLines(yours.split('\n'), plan.content.split('\n'))) + '\n');
      }
    }
  }
}

async function addItems(cwd, cfg, names, args) {
  const items = await resolve(cfg.registry, names);
  const installed = (cfg.installed ||= {});
  const pkgs = [];
  let wrote = 0;
  for (const item of items) {
    const before = installed[item.name];
    const version = item.meta?.version;
    const files = {};
    let complete = true;
    let updated = false;
    for (const file of item.files) {
      const plan = planFile(cfg, file, cwd, before?.files?.[targetFor(cfg, file)], args);
      if (plan.action === 'skip') {
        complete = false;
        const why = plan.recorded ? 'you changed it' : 'it differs from the registry and sunroom has no record of installing it';
        say(`  ${c.yellow('skip')} ${plan.target} ${c.dim(`(${why}; see the changes with "sunroom add ${item.name} --diff", replace with --overwrite)`)}`);
        continue;
      }
      files[plan.target] = hashText(plan.content);
      if (plan.action === 'same') continue;
      if (plan.action === 'update') updated = true;
      if (args['dry-run']) say(`  ${c.dim(`would ${plan.action === 'new' ? 'write' : plan.action}`)} ${plan.target}`);
      else {
        fs.mkdirSync(path.dirname(path.join(cwd, plan.target)), { recursive: true });
        fs.writeFileSync(path.join(cwd, plan.target), plan.content);
        say(`  ${c.green(plan.action === 'new' ? 'write' : plan.action)} ${plan.target}`);
      }
      wrote++;
    }
    if (updated) say(`  ${c.green('update')} ${item.name} ${before?.version ?? '?'} -> ${version ?? '?'}`);
    if (complete) installed[item.name] = version ? { version, files } : { files };
    pkgs.push(...(item.dependencies || []));
  }
  install(cwd, pkgs, args);
  return { items, wrote };
}

// ------------------------------------------------------------------ commands
async function init(cwd, args) {
  if (!fs.existsSync(path.join(cwd, 'package.json'))) fail('no package.json here. Run this in your project folder.');
  const src = fs.existsSync(path.join(cwd, 'src')) ? 'src' : '.';
  const cssCandidates = ['index.css', 'app.css', 'globals.css', 'styles.css', 'main.css'].map((f) => path.posix.join(src, f));
  const css = cssCandidates.find((f) => fs.existsSync(path.join(cwd, f))) || path.posix.join(src, 'index.css');
  const cfg = {
    $schema: 'https://sunroom.fezcode.studio/schema.json',
    registry: args.registry ? (/^https?:/.test(args.registry) ? args.registry : path.resolve(args.registry)) : DEFAULT_REGISTRY,
    importStyle: detectAlias(cwd) ? 'alias' : 'relative',
    css,
    paths: {
      components: path.posix.join(src, 'components/ui'),
      lib: path.posix.join(src, 'lib'),
      hooks: path.posix.join(src, 'hooks'),
      blocks: path.posix.join(src, 'components/blocks'),
      styles: path.posix.join(src, 'styles'),
    },
  };
  const file = path.join(cwd, CONFIG);
  if (fs.existsSync(file)) {
    if (!args.yes && !args.overwrite) fail(`${CONFIG} already exists (use --yes to replace its settings).`);
    // New settings, but keep what was installed and anything else in the file.
    const old = JSON.parse(fs.readFileSync(file, 'utf8'));
    Object.assign(cfg, { ...old, ...cfg, installed: old.installed ?? {} });
  }
  if (!args['dry-run']) saveConfig(cwd, cfg);
  say(`${c.green('✓')} wrote ${CONFIG} ${c.dim(`(imports: ${cfg.importStyle}, registry: ${cfg.registry})`)}`);

  await addItems(cwd, cfg, ['theme', 'utils'], args);
  if (!args['dry-run']) saveConfig(cwd, cfg);

  // Wire the theme into the stylesheet, after Tailwind.
  const cssAbs = path.join(cwd, css);
  const themeImport = `@import "./${path.posix.relative(path.posix.dirname(css), path.posix.join(cfg.paths.styles, 'sunroom.css'))}";`;
  let text = fs.existsSync(cssAbs) ? fs.readFileSync(cssAbs, 'utf8') : '';
  if (!text.includes('sunroom.css') && args['dry-run']) say(`  ${c.dim('would add')} the Sunroom theme to ${css}`);
  else if (!text.includes('sunroom.css')) {
    if (!/@import\s+["']tailwindcss["']/.test(text)) text = `@import "tailwindcss";\n${text}`;
    text = text.replace(/(@import\s+["']tailwindcss["'];?)/, `$1\n${themeImport}`);
    fs.mkdirSync(path.dirname(cssAbs), { recursive: true });
    fs.writeFileSync(cssAbs, text);
    say(`${c.green('✓')} added the Sunroom theme to ${css}`);
  }
  install(cwd, ['tailwindcss'], args);
  say(`\n${c.bold('Ready.')} Add components with ${c.bold('sunroom add button dialog')} or ${c.bold('sunroom add --all')}.`);
  say(c.dim('Tailwind v4 must be set up in your bundler (for Vite: @tailwindcss/vite).'));
}

async function add(cwd, args) {
  const cfg = loadConfig(cwd);
  let names = args._.slice(1);
  if (args.all) {
    const index = await readRegistry(cfg.registry, 'registry');
    if (!index) fail('the registry has no index (registry.json).');
    names = index.items.filter((i) => i.type === 'registry:ui' || (args.blocks && i.type === 'registry:block')).map((i) => i.name);
  }
  if (!names.length) fail('say which components to add, e.g. "sunroom add button", or use --all.');
  if (args.diff) return showDiff(cwd, cfg, names);
  const { items, wrote } = await addItems(cwd, cfg, names, args);
  if (!args['dry-run']) saveConfig(cwd, cfg);
  say(`${c.green('✓')} ${items.length} item(s) resolved, ${wrote} file(s) ${args['dry-run'] ? 'would change' : 'written'}.`);
}

/** Like a sort comparator for x.y.z versions; null when either isn't one. */
function compareVersions(a, b) {
  const re = /^(\d+)\.(\d+)\.(\d+)$/;
  const pa = typeof a === 'string' && a.match(re);
  const pb = typeof b === 'string' && b.match(re);
  if (!pa || !pb) return null;
  for (let i = 1; i <= 3; i++) if (+pa[i] !== +pb[i]) return +pa[i] - +pb[i];
  return 0;
}

/** Read-only: which installed items have newer versions, what changed, and what you edited. */
async function outdated(cwd) {
  const cfg = loadConfig(cwd);
  const rows = []; // { name, label, notes: string[], lines: string[], update: boolean }
  {
    for (const [name, rec] of Object.entries(cfg.installed || {})) {
      const item = await readRegistry(cfg.registry, name);
      if (!item) {
        rows.push({ name, label: 'not in the registry any more', notes: [], lines: [], update: false });
        continue;
      }
      const notes = [];
      for (const [target, hash] of Object.entries(rec.files || {})) {
        const abs = path.join(cwd, target);
        if (!fs.existsSync(abs)) notes.push(`missing ${target}`);
        else if (hashText(fs.readFileSync(abs, 'utf8')) !== hash && !notes.includes('edited')) notes.push('edited');
      }
      const latest = item.meta?.version;
      const order = compareVersions(latest, rec.version);
      if (!latest || (order === null && rec.version)) {
        rows.push({ name, label: 'no version information in the registry', notes, lines: [], update: false });
      } else if (!rec.version || order > 0) {
        const lines = (item.meta.changelog || [])
          .filter((e) => !rec.version || compareVersions(e.version, rec.version) > 0)
          .flatMap((e) => (e.changes || []).map((ch) => `${e.version}: ${ch}`));
        rows.push({ name, label: `${rec.version ?? 'version unknown'} -> ${latest}`, notes, lines, update: true });
      } else if (notes.some((n) => n.startsWith('missing'))) {
        rows.push({ name, label: `${latest}`, notes, lines: [], update: true });
      }
    }
  }
  // Items installed before sunroom kept a record (CLI 0.1): compare the files that are there.
  const index = await readRegistry(cfg.registry, 'registry');
  if (!index) fail(`no registry index at ${cfg.registry}`);
  let current = Object.keys(cfg.installed || {}).length;
  for (const entry of index.items) {
    if (cfg.installed?.[entry.name]) continue;
    if (!entry.files.every((file) => fs.existsSync(path.join(cwd, targetFor(cfg, file))))) continue;
    const item = await readRegistry(cfg.registry, entry.name);
    if (!item) continue;
    if (item.files.some((file) => planFile(cfg, file, cwd).action !== 'same')) {
      rows.push({ name: item.name, label: `version unknown, differs from latest ${item.meta?.version ?? ''}`.trim(), notes: [], lines: [], update: false });
    } else current++;
  }

  if (!rows.length) {
    say(`${c.green('✓')} Everything is up to date (${current} items).`);
    return;
  }
  for (const r of rows) {
    say(`  ${c.bold(r.name.padEnd(16))} ${r.label}${r.notes.length ? c.yellow(`  (${r.notes.join(', ')})`) : ''}`);
    for (const l of r.lines) say(c.dim(`      ${l}`));
  }
  const updatable = rows.filter((r) => r.update).map((r) => r.name);
  if (updatable.length) say(`\nUpdate with: ${c.bold(`sunroom add ${updatable.join(' ')}`)}`);
  if (rows.some((r) => r.notes.includes('edited') || r.label.startsWith('version unknown')))
    say(c.dim('Files you changed are skipped by add. Compare with "sunroom add <name> --diff", then replace with --overwrite.'));
  process.exitCode = 1;
}

async function list(cwd) {
  const file = path.join(cwd, CONFIG);
  const registry = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')).registry : DEFAULT_REGISTRY;
  const index = await readRegistry(registry, 'registry');
  if (!index) fail(`no registry index at ${registry}`);
  const groups = {};
  for (const i of index.items) (groups[i.meta?.category || 'other'] ||= []).push(i);
  for (const [cat, items] of Object.entries(groups)) {
    say(c.bold(cat));
    for (const i of items) say(`  ${i.name.padEnd(16)} ${(i.meta?.version ?? '').padEnd(8)} ${c.dim(i.description)}`);
  }
}

const args = parseArgs(process.argv.slice(2));
const cwd = path.resolve(args.cwd || process.cwd());
const cmd = args._[0];
const help = `sunroom: Sunroom components, copied into your project.

  sunroom init [--registry <url|dir>] [--yes]   set up the theme and helpers
  sunroom add <name...> | --all [--blocks]      copy components (and blocks) in
       [--overwrite] [--dry-run] [--no-install]
       [--diff]                                 show how your copies differ, write nothing
  sunroom list                                  show what's available
  sunroom outdated                              installed items with newer versions`;

if (cmd === 'init') await init(cwd, args);
else if (cmd === 'add') await add(cwd, args);
else if (cmd === 'list') await list(cwd);
else if (cmd === 'outdated') await outdated(cwd);
else if (!cmd || args.help || cmd === 'help') say(help);
else fail(`unknown command "${cmd}".\n\n${help}`);
