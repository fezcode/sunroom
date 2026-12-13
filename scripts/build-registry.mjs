// Builds the registry: public/r/registry.json (the index) and one
// public/r/<name>.json per item, in shadcn's registry-item format so both the
// sunroom CLI and `npx shadcn add <url>` can install from it.
//
//   node scripts/build-registry.mjs            (base URL from REGISTRY_URL,
//                                              default http://localhost:5199)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LOCK_PATH, hashItem, nextLock, readBaseline } from './versions.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const base = (process.env.REGISTRY_URL || 'http://localhost:5199').replace(/\/$/, '');
const outDir = path.join(root, 'public', 'r');

// Where each kind of file lands in a project (shadcn's registry types).
const TYPES = {
  ui: 'registry:ui',
  lib: 'registry:lib',
  hook: 'registry:hook',
  style: 'registry:file',
  // Blocks are whole sections or pages; shadcn's CLI installs them as components.
  block: 'registry:component',
};

const kindOf = (rel) =>
  rel.startsWith('hooks/') ? 'hook' : rel.startsWith('lib/') ? 'lib' : rel.startsWith('styles/') ? 'style' : rel.startsWith('blocks/') ? 'block' : 'ui';
const itemType = (t) => (t === 'style' ? 'registry:style' : t === 'block' ? 'registry:block' : TYPES[t]);

export function loadMeta() {
  const dir = path.join(root, 'registry', 'meta');
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')))
    .sort((a, b) => a.name.localeCompare(b.name));
}

function fileEntry(item, rel) {
  const abs = path.join(root, 'registry', rel);
  const content = fs.readFileSync(abs, 'utf8').replace(/\r\n/g, '\n');
  const kind = kindOf(rel);
  const entry = { path: `registry/${rel}`, type: TYPES[kind], content };
  if (kind === 'style') entry.target = `src/${rel}`;
  if (kind === 'block') entry.target = `src/components/${rel}`;
  return entry;
}

function build() {
  const items = loadMeta();
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  for (const item of items) {
    const out = {
      $schema: 'https://ui.shadcn.com/schema/registry-item.json',
      name: item.name,
      type: itemType(item.type),
      title: item.title,
      description: item.description,
      dependencies: item.dependencies,
      registryDependencies: item.registryDependencies.map((d) => `${base}/r/${d}.json`),
      files: item.files.map((rel) => fileEntry(item, rel)),
      meta: { category: item.category, version: item.version, changelog: item.changelog },
    };
    fs.writeFileSync(path.join(outDir, `${item.name}.json`), JSON.stringify(out, null, 2) + '\n');
  }
  const index = {
    $schema: 'https://ui.shadcn.com/schema/registry.json',
    name: 'sunroom',
    homepage: base,
    items: items.map((i) => ({
      name: i.name,
      type: itemType(i.type),
      title: i.title,
      description: i.description,
      dependencies: i.dependencies,
      registryDependencies: i.registryDependencies,
      files: i.files.map((rel) => ({ path: `registry/${rel}`, type: TYPES[kindOf(rel)] })),
      meta: { category: i.category, version: i.version },
    })),
  };
  fs.writeFileSync(path.join(outDir, 'registry.json'), JSON.stringify(index, null, 2) + '\n');

  // The versions lock: see scripts/versions.mjs.
  const hashes = Object.fromEntries(items.map((i) => [i.name, hashItem(i, root)]));
  fs.writeFileSync(path.join(root, LOCK_PATH), JSON.stringify(nextLock(items, hashes, readBaseline(root)), null, 2) + '\n');
  console.log(`registry: ${items.length} items -> ${path.relative(root, outDir)} (base ${base})`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) build();
