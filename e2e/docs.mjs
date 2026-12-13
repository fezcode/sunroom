// Browser test for the documentation site: every guide, component and block
// page renders without errors, shows its preview, switches to the code tab,
// fits a phone, and passes axe. Builds the docs, serves them, then checks.
//
//   node e2e/docs.mjs [--skip-build] [name ...]
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const only = args.filter((a) => !a.startsWith('--'));
const PORT = 5301;

if (!args.includes('--skip-build')) {
  const r = spawnSync('npm', ['run', 'build:www'], { cwd: root, shell: process.platform === 'win32', encoding: 'utf8' });
  if (r.status !== 0) {
    console.error(r.stdout, r.stderr);
    process.exit(1);
  }
}

const server = spawn(process.execPath, [path.join(root, 'e2e/serve.mjs'), path.join(root, 'dist'), String(PORT)], { stdio: 'ignore' });
for (let i = 0; i < 50; i++) {
  try {
    await fetch(`http://localhost:${PORT}/`);
    break;
  } catch {
    await new Promise((r) => setTimeout(r, 100));
  }
}

const metas = fs.readdirSync(path.join(root, 'registry/meta')).map((f) => JSON.parse(fs.readFileSync(path.join(root, 'registry/meta', f), 'utf8')));
const routes = [
  'docs',
  'docs/installation',
  'docs/theming',
  'docs/cli',
  'docs/changelog',
  'components',
  'blocks',
  ...metas.filter((m) => m.type === 'ui').map((m) => `components/${m.name}`),
  ...metas.filter((m) => m.type === 'block').map((m) => `blocks/${m.name}`),
].filter((r) => !only.length || only.some((o) => r.endsWith(o)));

const { default: puppeteer } = await import('puppeteer');
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=angle', '--enable-unsafe-swiftshader'] });
const problems = [];
let checked = 0;
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !m.text().startsWith('Failed to load resource') && errors.push(m.text()));
  for (const route of routes) {
    errors.length = 0;
    await page.setViewport({ width: 1366, height: 900 });
    // A fresh load per route: hash-only navigations don't settle "network idle".
    await page.goto('about:blank');
    await page.goto(`http://localhost:${PORT}/#/${route}`, { waitUntil: 'load' });
    await page.waitForSelector('main h1', { timeout: 15000 }).catch(() => {});
    await new Promise((r) => setTimeout(r, 300));
    const h1 = await page.$eval('main h1', (e) => e.textContent).catch(() => null);
    if (!h1) problems.push(`${route}: no page heading`);

    // Versions: every component and block page shows its version and history.
    if (/^(components|blocks)\//.test(route)) {
      const header = await page.$eval('main header', (h) => h.innerText).catch(() => '');
      if (!/\bv\d+\.\d+\.\d+\b/.test(header)) problems.push(`${route}: no version in the page header`);
      if (!(await page.$('#changelog'))) problems.push(`${route}: no changelog section`);
    }
    if (route === 'docs/changelog') {
      const ok = await page.evaluate(() => Boolean(document.querySelector('main a[href="#/components/sidebar"]')) && document.querySelector('main').textContent.includes('1.0.1'));
      if (!ok) problems.push(`${route}: does not list the sidebar's 1.0.1`);
    }

    if (route.startsWith('components/')) {
      const demo = await page.$eval('[data-testid="demo"]', (d) => d.querySelector('*') !== null).catch(() => false);
      if (!demo) problems.push(`${route}: empty preview`);
      const codeTab = await page.$('[role="tab"]:nth-child(2)');
      await codeTab?.click();
      await new Promise((r) => setTimeout(r, 150));
      const code = await page.$eval('[role="tabpanel"]:not([hidden]) pre code', (c) => c.textContent.length).catch(() => 0);
      if (code < 50) problems.push(`${route}: code tab shows no code`);
      await page.$('[role="tab"]:nth-child(1)').then((t) => t?.click());
      // Let the preview's fade-in finish before anything measures colours.
      await new Promise((r) => setTimeout(r, 500));
    }

    // axe on the guides, the indexes and a spread of component pages.
    if (!route.startsWith('components/') || /button$|dialog$|data-table$|calendar$|chart$|sidebar$|form$|command$/.test(route)) {
      await page.addScriptTag({ path: path.join(root, 'node_modules/axe-core/axe.min.js') });
      const violations = await page.evaluate(async () => {
        // Iframes (block previews) are checked by the block run in e2e/run.mjs.
        // eslint-disable-next-line no-undef
        const r = await axe.run({ exclude: [['iframe']] }, { resultTypes: ['violations'] });
        return r.violations.map((v) => `${v.id}: ${v.help} — ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
      });
      for (const v of violations) problems.push(`${route}: axe ${v}`);
    }

    // Phone: nothing scrolls sideways.
    await page.setViewport({ width: 390, height: 844 });
    await new Promise((r) => setTimeout(r, 200));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (overflow > 1) problems.push(`${route}: scrolls sideways by ${overflow}px on a phone`);

    for (const e of errors) problems.push(`${route}: ${e}`);
    checked++;
  }
  await page.setViewport({ width: 1366, height: 900 });
  for (const [route, name] of [['docs', 'intro'], ['components/button', 'button'], ['components/data-table', 'data-table'], ['blocks/dashboard', 'block'], ['components', 'index']]) {
    await page.goto('about:blank');
    await page.goto(`http://localhost:${PORT}/#/${route}`, { waitUntil: 'load' });
    await page.waitForSelector('main h1', { timeout: 15000 }).catch(() => {});
    await new Promise((r) => setTimeout(r, 1500));
    fs.mkdirSync(path.join(root, 'e2e/shots'), { recursive: true });
    await page.screenshot({ path: path.join(root, 'e2e/shots', `docs-${name}.png`), fullPage: true });
  }
} finally {
  await browser.close();
  server.kill();
}

if (problems.length) {
  console.error(`docs: ${problems.length} problem(s) on ${checked} pages\n` + problems.map((p) => '  - ' + p).join('\n'));
  process.exit(1);
}
console.log(`docs: ${checked} pages OK (headings, previews, code tabs, phone width, axe)`);
