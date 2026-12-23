// The theme carries the signature motion so components stay CSP-safe: check the
// rules exist, every loop stops under reduced motion, and tokens are defined.
import fs from 'node:fs';
import path from 'node:path';

const css = fs.readFileSync(path.resolve(__dirname, '../styles/sunroom.css'), 'utf8');

describe('sunroom.css', () => {
  it('defines the Sunroom tokens and accents', () => {
    for (const token of ['--paper: #faf9f6', '--ink: #16130f', '--terra: #c96442', '--sage: #3f7a5c', '--brass: #e3b65b', '--indigo: #4a54c9', '--blue: #2470b8'])
      expect(css).toContain(token);
    for (const accent of ['terra', 'sage', 'brass', 'indigo', 'blue']) expect(css).toContain(`[data-accent="${accent}"]`);
  });

  it('defines every keyframe the components use', () => {
    const used = new Set<string>();
    const dir = path.resolve(__dirname, '../ui');
    for (const f of fs.readdirSync(dir)) for (const m of fs.readFileSync(path.join(dir, f), 'utf8').matchAll(/animate-(day-[a-z-]+)/g)) used.add(m[1]!);
    for (const m of css.matchAll(/animation:\s*(day-[a-z-]+)/g)) used.add(m[1]!);
    for (const name of used) expect(css, `@keyframes ${name}`).toMatch(new RegExp(`@keyframes ${name}(?![a-z-])`));
  });

  it('stops the signature loops under prefers-reduced-motion', () => {
    const reduced = css.slice(css.indexOf('@layer components'));
    expect(reduced).toMatch(/prefers-reduced-motion: reduce\)\s*\{[\s\S]*\[data-slot="shapes"\] \*,[\s\S]*animation: none !important/);
  });
});
