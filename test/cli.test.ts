// The CLI against a local registry folder: init, add with dependency
// resolution, alias vs relative imports, no-op re-runs, --overwrite, and
// refusing unsafe package names from a registry.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = path.resolve(__dirname, '..');
const cli = path.join(root, 'cli', 'index.mjs');
const registry = path.join(root, 'public', 'r');

function run(cwd: string, ...args: string[]) {
  const r = spawnSync(process.execPath, [cli, ...args, '--cwd', cwd, '--no-install'], { encoding: 'utf8' });
  return { code: r.status, out: (r.stdout || '') + (r.stderr || '') };
}
function project(withAlias: boolean) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sunroom-cli-'));
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', dependencies: { react: '19' } }));
  fs.mkdirSync(path.join(dir, 'src'));
  fs.writeFileSync(path.join(dir, 'src/index.css'), '@import "tailwindcss";\n');
  if (withAlias) fs.writeFileSync(path.join(dir, 'tsconfig.json'), '{ // comment\n "compilerOptions": { "paths": { "@/*": ["./src/*"] }, },\n}');
  return dir;
}

beforeAll(() => {
  spawnSync(process.execPath, [path.join(root, 'scripts/build-registry.mjs')]);
});

describe('sunroom CLI', () => {
  it('init writes the config, theme and utils, and wires the theme after Tailwind', () => {
    const dir = project(false);
    const r = run(dir, 'init', '--registry', registry);
    expect(r.code, r.out).toBe(0);
    const cfg = JSON.parse(fs.readFileSync(path.join(dir, 'sunroom.json'), 'utf8'));
    expect(cfg.importStyle).toBe('relative');
    expect(fs.existsSync(path.join(dir, 'src/styles/sunroom.css'))).toBe(true);
    expect(fs.existsSync(path.join(dir, 'src/lib/utils.ts'))).toBe(true);
    expect(fs.readFileSync(path.join(dir, 'src/index.css'), 'utf8')).toBe('@import "tailwindcss";\n@import "./styles/sunroom.css";\n');
  });

  it('add resolves registry dependencies and rewrites imports to relative paths', () => {
    const dir = project(false);
    run(dir, 'init', '--registry', registry);
    const r = run(dir, 'add', 'field');
    expect(r.code, r.out).toBe(0);
    const field = fs.readFileSync(path.join(dir, 'src/components/ui/field.tsx'), 'utf8');
    expect(field).toContain("from '../../lib/utils'");
    expect(field).toContain("from './label'");
    expect(fs.existsSync(path.join(dir, 'src/components/ui/label.tsx'))).toBe(true);
  });

  it('keeps @/ imports when the project has the alias (tsconfig with comments)', () => {
    const dir = project(true);
    run(dir, 'init', '--registry', registry);
    run(dir, 'add', 'dialog');
    const dialog = fs.readFileSync(path.join(dir, 'src/components/ui/dialog.tsx'), 'utf8');
    expect(dialog).toContain("from '@/lib/utils'");
  });

  it('installs a block into components/blocks with every component it uses', () => {
    const dir = project(false);
    run(dir, 'init', '--registry', registry);
    const r = run(dir, 'add', 'sign-in');
    expect(r.code, r.out).toBe(0);
    const block = fs.readFileSync(path.join(dir, 'src/components/blocks/sign-in.tsx'), 'utf8');
    const used = [...block.matchAll(/from '\.\.\/ui\/([a-z-]+)'/g)].map((m) => m[1]);
    expect(used.length).toBeGreaterThan(3);
    for (const name of used) expect(fs.existsSync(path.join(dir, 'src/components/ui', `${name}.tsx`)), name).toBe(true);
  });

  it('add --all leaves blocks out unless --blocks is given', () => {
    const dir = project(false);
    run(dir, 'init', '--registry', registry);
    run(dir, 'add', '--all');
    expect(fs.existsSync(path.join(dir, 'src/components/blocks'))).toBe(false);
    run(dir, 'add', '--all', '--blocks');
    expect(fs.readdirSync(path.join(dir, 'src/components/blocks')).length).toBeGreaterThanOrEqual(10);
  });

  it('never overwrites edits unless asked', () => {
    const dir = project(false);
    run(dir, 'init', '--registry', registry);
    run(dir, 'add', 'button');
    const file = path.join(dir, 'src/components/ui/button.tsx');
    fs.writeFileSync(file, '// mine\n');
    expect(run(dir, 'add', 'button').out).toContain('skip');
    expect(fs.readFileSync(file, 'utf8')).toBe('// mine\n');
    run(dir, 'add', 'button', '--overwrite');
    expect(fs.readFileSync(file, 'utf8')).toContain('buttonVariants');
  });

  it('fails clearly for an unknown component', () => {
    const dir = project(false);
    run(dir, 'init', '--registry', registry);
    const r = run(dir, 'add', 'nope');
    expect(r.code).toBe(1);
    expect(r.out).toContain('no component called "nope"');
  });

  it('refuses to pass a non-package name from the registry to the package manager', () => {
    const evil = fs.mkdtempSync(path.join(os.tmpdir(), 'sunroom-evil-'));
    for (const f of ['utils.json', 'theme.json']) fs.copyFileSync(path.join(registry, f), path.join(evil, f));
    const item = JSON.parse(fs.readFileSync(path.join(registry, 'badge.json'), 'utf8'));
    item.dependencies = ['left-pad & calc.exe'];
    item.registryDependencies = [];
    fs.writeFileSync(path.join(evil, 'badge.json'), JSON.stringify(item));
    const dir = project(false);
    run(dir, 'init', '--registry', evil);
    const r = spawnSync(process.execPath, [cli, 'add', 'badge', '--cwd', dir], { encoding: 'utf8' });
    expect(r.status).toBe(1);
    expect(r.stderr + r.stdout).toContain('not a package name');
  });
});

// ------------------------------------------------------------------ versions
const sha = (text: string) => require('node:crypto').createHash('sha256').update(text.replace(/\r\n/g, '\n')).digest('hex');
const readCfg = (dir: string) => JSON.parse(fs.readFileSync(path.join(dir, 'sunroom.json'), 'utf8'));
const writeCfg = (dir: string, cfg: unknown) => fs.writeFileSync(path.join(dir, 'sunroom.json'), JSON.stringify(cfg, null, 2) + '\n');
const SIDEBAR = 'src/components/ui/sidebar.tsx';

/** A copy of the built registry that a test can change. */
function registryCopy(edit?: (dir: string) => void) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sunroom-reg-'));
  for (const f of fs.readdirSync(registry)) fs.copyFileSync(path.join(registry, f), path.join(dir, f));
  edit?.(dir);
  return dir;
}
/** Sidebar 1.0.2 with one extra line and a changelog entry. */
function bumpSidebar(dir: string, changes = ['Wider rail.']) {
  const file = path.join(dir, 'sidebar.json');
  const item = JSON.parse(fs.readFileSync(file, 'utf8'));
  item.files[0].content += '// 1.0.2\n';
  item.meta.version = '1.0.2';
  item.meta.changelog.unshift({ version: '1.0.2', date: '2026-12-13', changes });
  fs.writeFileSync(file, JSON.stringify(item));
}
/** A project with sidebar installed from the real registry, then pointed at `next`. */
function installedThenMoved(next: string) {
  const dir = project(false);
  run(dir, 'init', '--registry', registry);
  run(dir, 'add', 'sidebar');
  writeCfg(dir, { ...readCfg(dir), registry: next });
  return dir;
}

describe('sunroom CLI versions', () => {
  it('records what add installs', () => {
    const dir = project(false);
    run(dir, 'init', '--registry', registry);
    expect(run(dir, 'add', 'sidebar').code).toBe(0);
    const { installed } = readCfg(dir);
    expect(installed.sidebar.version).toBe('1.0.1');
    expect(installed.sidebar.files[SIDEBAR]).toBe(sha(fs.readFileSync(path.join(dir, SIDEBAR), 'utf8')));
    expect(installed.button).toBeDefined();
  });

  it('updates an unedited file without --overwrite', () => {
    const dir = installedThenMoved(registryCopy(bumpSidebar));
    const r = run(dir, 'add', 'sidebar');
    expect(r.code, r.out).toBe(0);
    expect(r.out).toMatch(/update.*sidebar.*1\.0\.1.*1\.0\.2/);
    expect(fs.readFileSync(path.join(dir, SIDEBAR), 'utf8')).toContain('// 1.0.2');
    expect(readCfg(dir).installed.sidebar.version).toBe('1.0.2');
  });

  it('skips an edited file and keeps its record', () => {
    const dir = installedThenMoved(registryCopy(bumpSidebar));
    fs.appendFileSync(path.join(dir, SIDEBAR), '// mine\n');
    const r = run(dir, 'add', 'sidebar');
    expect(r.out).toContain('skip');
    expect(r.out).toContain('--diff');
    expect(fs.readFileSync(path.join(dir, SIDEBAR), 'utf8')).toContain('// mine');
    expect(readCfg(dir).installed.sidebar.version).toBe('1.0.1');
  });

  it('treats CRLF copies as unedited', () => {
    const dir = installedThenMoved(registryCopy(bumpSidebar));
    const file = path.join(dir, SIDEBAR);
    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(/\n/g, '\r\n'));
    expect(run(dir, 'add', 'sidebar').out).toMatch(/update/);
    expect(fs.readFileSync(file, 'utf8')).toContain('// 1.0.2');
  });

  it('dry-run writes nothing, not even sunroom.json', () => {
    const dir = installedThenMoved(registryCopy(bumpSidebar));
    const before = fs.readFileSync(path.join(dir, 'sunroom.json'), 'utf8');
    run(dir, 'add', 'sidebar', '--dry-run');
    expect(fs.readFileSync(path.join(dir, 'sunroom.json'), 'utf8')).toBe(before);
    expect(fs.readFileSync(path.join(dir, SIDEBAR), 'utf8')).not.toContain('// 1.0.2');
  });

  it('init again keeps the record and respects edits', () => {
    const dir = project(false);
    run(dir, 'init', '--registry', registry);
    run(dir, 'add', 'button');
    const css = path.join(dir, 'src/styles/sunroom.css');
    fs.appendFileSync(css, '/* mine */\n');
    const r = run(dir, 'init', '--yes', '--registry', registry);
    expect(r.code, r.out).toBe(0);
    expect(readCfg(dir).installed.button).toBeDefined();
    expect(fs.readFileSync(css, 'utf8')).toContain('/* mine */');
    expect(r.out).toContain('skip');
  });

  it('list shows versions', () => {
    const r = spawnSync(process.execPath, [cli, 'list'], { encoding: 'utf8', env: { ...process.env, SUNROOM_REGISTRY: registry }, cwd: os.tmpdir() });
    expect(r.stdout).toMatch(/sidebar\s.*1\.0\.1/);
  });
});

describe('sunroom outdated', () => {
  const outdated = (dir: string) => {
    const before = fs.readFileSync(path.join(dir, 'sunroom.json'), 'utf8');
    const r = run(dir, 'outdated');
    // outdated never writes.
    expect(fs.readFileSync(path.join(dir, 'sunroom.json'), 'utf8')).toBe(before);
    return r;
  };

  it('lists newer versions with what changed', () => {
    const dir = installedThenMoved(registryCopy(bumpSidebar));
    const r = outdated(dir);
    expect(r.code).toBe(1);
    expect(r.out).toContain('1.0.1 -> 1.0.2');
    expect(r.out).toContain('Wider rail.');
    expect(r.out).toContain('sunroom add sidebar');
    expect(r.out).not.toContain('edited');
  });

  it('marks edited copies', () => {
    const dir = installedThenMoved(registryCopy(bumpSidebar));
    fs.appendFileSync(path.join(dir, SIDEBAR), '// mine\n');
    expect(outdated(dir).out).toContain('edited');
  });

  it('is quiet and exits 0 when current', () => {
    const dir = installedThenMoved(registry);
    const r = outdated(dir);
    expect(r.code, r.out).toBe(0);
    expect(r.out).toContain('up to date');
  });

  it('reports missing files and removed items', () => {
    const dir = installedThenMoved(registry);
    fs.rmSync(path.join(dir, SIDEBAR));
    const cfg = readCfg(dir);
    cfg.installed.ghost = { version: '1.0.0', files: {} };
    writeCfg(dir, cfg);
    const r = outdated(dir);
    expect(r.code).toBe(1);
    expect(r.out).toContain('missing');
    expect(r.out).toMatch(/ghost.*not in the registry/);
  });

  it('copes with a registry without versions', () => {
    const next = registryCopy((d) => {
      const file = path.join(d, 'sidebar.json');
      const item = JSON.parse(fs.readFileSync(file, 'utf8'));
      delete item.meta.version;
      fs.writeFileSync(file, JSON.stringify(item));
    });
    expect(outdated(installedThenMoved(next)).out).toMatch(/sidebar.*no version information/);
  });

  it('handles projects from before versions', () => {
    const dir = installedThenMoved(registry);
    const cfg = readCfg(dir);
    delete cfg.installed;
    writeCfg(dir, cfg);
    fs.appendFileSync(path.join(dir, 'src/components/ui/button.tsx'), '// mine\n');
    const r = outdated(dir);
    expect(r.out).toMatch(/button.*version unknown/);
    expect(r.out).not.toMatch(/sidebar.*version unknown/);
    expect(r.code).toBe(1);
  });
});

describe('sunroom add --diff', () => {
  const plain = (s: string) => s.replace(/\x1b\[[0-9;]*m/g, '');

  it('shows how your copy differs and writes nothing', () => {
    const dir = installedThenMoved(registry);
    const file = path.join(dir, SIDEBAR);
    const original = fs.readFileSync(file, 'utf8');
    const line = original.split('\n').find((l) => l.includes("storageKey = 'sunroom-sidebar'"))!;
    fs.writeFileSync(file, original.replace(line, line.replace('sunroom-sidebar', 'my-sidebar')));
    const cfg = fs.readFileSync(path.join(dir, 'sunroom.json'), 'utf8');
    const before = fs.readFileSync(file, 'utf8');
    const r = run(dir, 'add', 'sidebar', '--diff');
    const out = plain(r.out);
    expect(r.code, out).toBe(0);
    expect(out).toContain(`--- ${SIDEBAR} (yours)`);
    expect(out).toContain(`+++ ${SIDEBAR} (registry 1.0.1)`);
    expect(out).toMatch(/^@@ -\d+,\d+ \+\d+,\d+ @@/m);
    expect(out).toContain(`-${line.replace('sunroom-sidebar', 'my-sidebar')}`);
    expect(out).toContain(`+${line}`);
    expect(fs.readFileSync(file, 'utf8')).toBe(before);
    expect(fs.readFileSync(path.join(dir, 'sunroom.json'), 'utf8')).toBe(cfg);
  });

  it('says when a copy is identical or not installed', () => {
    const dir = installedThenMoved(registry);
    expect(plain(run(dir, 'add', 'sidebar', '--diff').out)).toContain('no differences');
    const r = plain(run(dir, 'add', 'dialog', '--diff').out);
    expect(r).toMatch(/dialog\.tsx.*not installed/);
    expect(fs.existsSync(path.join(dir, 'src/components/ui/dialog.tsx'))).toBe(false);
  });
});

describe('review fixes', () => {
  it('outdated still checks items installed before records existed', () => {
    const next = registryCopy((d) => {
      const file = path.join(d, 'button.json');
      const item = JSON.parse(fs.readFileSync(file, 'utf8'));
      item.files[0].content += '// 1.1.0\n';
      item.meta.version = '1.1.0';
      fs.writeFileSync(file, JSON.stringify(item));
    });
    const dir = installedThenMoved(next);
    const cfg = readCfg(dir);
    delete cfg.installed.button; // installed by 0.1.x: no record
    writeCfg(dir, cfg);
    const r = run(dir, 'outdated');
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/button.*version unknown/);
  });

  it.each(['react@1 | calc', 'react@>out.txt', 'react@1 & calc'])('refuses the package name %s from a registry', (name) => {
    const evil = registryCopy((d) => {
      const item = JSON.parse(fs.readFileSync(path.join(d, 'badge.json'), 'utf8'));
      item.dependencies = [name];
      item.registryDependencies = [];
      fs.writeFileSync(path.join(d, 'badge.json'), JSON.stringify(item));
    });
    const dir = project(false);
    run(dir, 'init', '--registry', evil);
    const r = spawnSync(process.execPath, [cli, 'add', 'badge', '--cwd', dir], { encoding: 'utf8' });
    expect(r.status).toBe(1);
    expect(r.stderr + r.stdout).toContain('not a package name');
  });

  it('refuses a registry file target outside the project', () => {
    const evil = registryCopy((d) => {
      const item = JSON.parse(fs.readFileSync(path.join(d, 'theme.json'), 'utf8'));
      item.files[0].target = '../../escaped.css';
      fs.writeFileSync(path.join(d, 'theme.json'), JSON.stringify(item));
    });
    const dir = project(false);
    const r = run(dir, 'init', '--registry', evil);
    expect(r.code).toBe(1);
    expect(r.out).toContain('outside the project');
    expect(fs.existsSync(path.resolve(dir, '../../escaped.css'))).toBe(false);
  });

  it('does not claim you changed a file it never recorded', () => {
    const dir = installedThenMoved(registryCopy(bumpSidebar));
    const cfg = readCfg(dir);
    delete cfg.installed;
    writeCfg(dir, cfg);
    const r = run(dir, 'add', 'sidebar');
    expect(r.out).toContain('skip');
    expect(r.out).not.toContain('you changed it');
    expect(r.out).toContain('--diff');
  });

  it('init --dry-run leaves the stylesheet alone', () => {
    const dir = project(false);
    const css = path.join(dir, 'src/index.css');
    const before = fs.readFileSync(css, 'utf8');
    run(dir, 'init', '--registry', registry, '--dry-run');
    expect(fs.readFileSync(css, 'utf8')).toBe(before);
    expect(fs.existsSync(path.join(dir, 'sunroom.json'))).toBe(false);
  });
});
