// Checks that the registry is installable and complete:
//  - every item's files exist, and every component has a demo and a test;
//  - every import a file makes is declared: '@/components/ui/x' and
//    '@/lib/...' as registryDependencies, bare packages as dependencies;
//  - nothing is declared that isn't used, and no registry dependency is missing
//    or circular;
//  - the built JSON matches the sources;
//  - versions and changelogs are well formed, and changed items were bumped
//    (scripts/versions.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadMeta } from './build-registry.mjs';
import { checkVersions, hashItem, readBaseline, readLock } from './versions.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const items = loadMeta();
const byName = new Map(items.map((i) => [i.name, i]));
const problems = [];
const bad = (item, msg) => problems.push(`${item.name}: ${msg}`);

// Packages a project always has, or that a file may import without declaring.
const IMPLICIT = new Set(['react', 'react-dom']);
const pkgName = (spec) => (spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]);

for (const item of items) {
  if (!/^[a-z][a-z0-9-]*$/.test(item.name)) bad(item, 'name must be kebab-case');
  for (const k of ['title', 'description', 'category', 'type']) if (!item[k]) bad(item, `missing ${k}`);
  const usedRegistry = new Set();
  const usedPkgs = new Set();
  for (const rel of item.files) {
    const abs = path.join(root, 'registry', rel);
    if (!fs.existsSync(abs)) {
      bad(item, `file ${rel} does not exist`);
      continue;
    }
    const src = fs.readFileSync(abs, 'utf8');
    if (rel.endsWith('.css')) {
      for (const m of src.matchAll(/@import\s+"([^"]+)"/g)) if (!m[1].startsWith('.') && m[1] !== 'tailwindcss') usedPkgs.add(pkgName(m[1]));
      continue;
    }
    for (const m of src.matchAll(/(?:import|export)\s[^'"]*?from\s+['"]([^'"]+)['"]|import\s+['"]([^'"]+)['"]/g)) {
      const spec = m[1] || m[2];
      if (spec.startsWith('@/components/ui/')) usedRegistry.add(spec.slice('@/components/ui/'.length));
      else if (spec === '@/lib/utils') usedRegistry.add('utils');
      else if (spec.startsWith('@/hooks/')) usedRegistry.add(spec.slice('@/hooks/'.length));
      else if (spec.startsWith('@/')) bad(item, `unknown alias import ${spec}`);
      else if (spec.startsWith('.')) bad(item, `relative import ${spec}: use @/ aliases so the CLI can place files`);
      else if (!IMPLICIT.has(pkgName(spec))) usedPkgs.add(pkgName(spec));
    }
  }
  const declaredReg = new Set(item.registryDependencies);
  const declaredPkg = new Set(item.dependencies);
  for (const r of usedRegistry) if (!declaredReg.has(r)) bad(item, `imports ${r} but does not list it in registryDependencies`);
  for (const r of declaredReg) {
    if (!byName.has(r)) bad(item, `registryDependency ${r} does not exist`);
    else if (!usedRegistry.has(r)) bad(item, `lists ${r} in registryDependencies but never imports it`);
  }
  for (const p of usedPkgs) if (!declaredPkg.has(p)) bad(item, `imports ${p} but does not list it in dependencies`);
  for (const p of declaredPkg) if (!usedPkgs.has(p)) bad(item, `lists ${p} in dependencies but never imports it`);

  if (item.type === 'ui' || item.type === 'block') {
    // A block is its own demo; it still needs tests.
    const needs = item.type === 'block' ? [['tests', '.test.tsx']] : [['demos', '.tsx'], ['tests', '.test.tsx']];
    for (const [dir, ext] of needs) {
      if (!fs.existsSync(path.join(root, 'registry', dir, item.name + ext))) bad(item, `missing registry/${dir}/${item.name}${ext}`);
    }
  }
}

// Cycles in registry dependencies.
const state = new Map();
function visit(name, trail) {
  if (state.get(name) === 'done') return;
  if (state.get(name) === 'busy') {
    problems.push(`dependency cycle: ${[...trail, name].join(' -> ')}`);
    return;
  }
  state.set(name, 'busy');
  for (const d of byName.get(name)?.registryDependencies || []) visit(d, [...trail, name]);
  state.set(name, 'done');
}
for (const i of items) visit(i.name, []);

// Built output in sync with the sources.
const outDir = path.join(root, 'public', 'r');
for (const item of items) {
  const file = path.join(outDir, `${item.name}.json`);
  if (!fs.existsSync(file)) {
    bad(item, 'not built (run npm run build:registry)');
    continue;
  }
  const built = JSON.parse(fs.readFileSync(file, 'utf8'));
  item.files.forEach((rel, i) => {
    const src = fs.readFileSync(path.join(root, 'registry', rel), 'utf8').replace(/\r\n/g, '\n');
    if (built.files[i]?.content !== src) bad(item, `built ${rel} is stale (run npm run build:registry)`);
  });
}

// Versions.
problems.push(...checkVersions(items, Object.fromEntries(items.map((i) => [i.name, hashItem(i, root)])), readBaseline(root), readLock(root)));

if (problems.length) {
  console.error(`registry check: ${problems.length} problem(s)\n` + problems.map((p) => '  - ' + p).join('\n'));
  process.exit(1);
}
console.log(`registry check: ${items.length} items OK`);
