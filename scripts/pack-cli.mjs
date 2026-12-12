// Packs the CLI as a tiny dependency-free npm package, dist/sunroom.tgz.
// `npm run publish:cli` publishes it to npm as "sunroom"; the docs site also
// serves a copy at https://fezcode.com/sunroom/sunroom.tgz.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'dist');
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'sunroom-cli-'));
const { version } = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

for (const f of ['index.mjs', 'README.md']) fs.copyFileSync(path.join(root, 'cli', f), path.join(work, f));
fs.writeFileSync(
  path.join(work, 'package.json'),
  JSON.stringify(
    {
      name: 'sunroom',
      version,
      description: 'Copy Sunroom components into your project.',
      type: 'module',
      bin: { sunroom: 'index.mjs' },
      files: ['index.mjs', 'README.md'],
      engines: { node: '>=18' },
      keywords: ['react', 'components', 'tailwind', 'shadcn', 'cli'],
      homepage: 'https://fezcode.com/sunroom/',
      repository: { type: 'git', url: 'git+https://github.com/fezcode/sunroom.git' },
    },
    null,
    2,
  ),
);
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const name = execFileSync(npm, ['pack', '--silent', '--pack-destination', out], { cwd: work, encoding: 'utf8', shell: process.platform === 'win32' })
  .trim()
  .split('\n')
  .pop();
fs.mkdirSync(out, { recursive: true });
fs.renameSync(path.join(out, name), path.join(out, 'sunroom.tgz'));
fs.rmSync(work, { recursive: true, force: true });
console.log(`cli: dist/sunroom.tgz (sunroom ${version})`);
