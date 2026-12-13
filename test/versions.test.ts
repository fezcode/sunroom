// Version rules for registry items: the changelog's shape, and that a change to
// an item's files comes with a version bump (against the committed lock).
// @ts-expect-error: plain ESM script without types
import { checkVersions, compareVersions, nextLock } from '../scripts/versions.mjs';

type Item = { name: string; version: string; changelog: { version: string; date: string; changes: string[] }[] };

const item = (version = '1.0.1', changelog?: Item['changelog']): Item => ({
  name: 'a',
  version,
  changelog: changelog ?? [
    { version: '1.0.1', date: '2026-12-12', changes: ['Fix.'] },
    { version: '1.0.0', date: '2026-12-09', changes: ['First release.'] },
  ],
});

describe('checkVersions', () => {
  it('accepts an unchanged item', () => {
    const lock = { a: { version: '1.0.1', hash: 'h' } };
    expect(checkVersions([item()], { a: 'h' }, lock, lock)).toEqual([]);
  });

  it('asks for a bump when files changed but the version did not', () => {
    const lock = { a: { version: '1.0.1', hash: 'old' } };
    const problems = checkVersions([item()], { a: 'new' }, lock, lock);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('a: changed: bump its version and add a changelog entry');
  });

  it('lets you keep editing after one bump', () => {
    const baseline = { a: { version: '1.0.0', hash: 'h1' } };
    expect(checkVersions([item()], { a: 'h2' }, baseline, { a: { version: '1.0.1', hash: 'h2' } })).toEqual([]);
    expect(nextLock([item()], { a: 'h3' }, baseline)).toEqual({ a: { version: '1.0.1', hash: 'h3' } });
  });

  it('keeps the baseline entry in the next lock while the version is unchanged', () => {
    const baseline = { a: { version: '1.0.1', hash: 'h1' } };
    expect(nextLock([item()], { a: 'h2' }, baseline)).toEqual(baseline);
  });

  it('rejects a version that went down', () => {
    const baseline = { a: { version: '1.0.2', hash: 'h' } };
    const problems = checkVersions([item()], { a: 'h' }, baseline, { a: { version: '1.0.1', hash: 'h' } });
    expect(problems.join('\n')).toContain('version went down');
  });

  it('validates the changelog', () => {
    const run = (i: Item) => checkVersions([i], { a: 'h' }, null, { a: { version: i.version, hash: 'h' } });
    expect(run(item('1.0', [{ version: '1.0', date: '2026-12-09', changes: ['x'] }])).join('\n')).toMatch(/a: version/);
    expect(run(item('1.0.0', [])).join('\n')).toMatch(/a: .*changelog/);
    expect(run(item('1.0.2')).join('\n')).toMatch(/a: .*first changelog entry/);
    expect(
      run(
        item('1.0.1', [
          { version: '1.0.1', date: '2026-12-12', changes: ['x'] },
          { version: '1.0.1', date: '2026-12-09', changes: ['y'] },
        ]),
      ).join('\n'),
    ).toMatch(/a: .*newest first/);
    expect(run(item('1.0.0', [{ version: '1.0.0', date: '12/12/2026', changes: ['x'] }])).join('\n')).toMatch(/a: .*date/);
    expect(run(item('1.0.0', [{ version: '1.0.0', date: '2026-12-09', changes: [] }])).join('\n')).toMatch(/a: .*changes/);
  });

  it('reports a stale lock', () => {
    const baseline = { a: { version: '1.0.0', hash: 'h1' } };
    const problems = checkVersions([item()], { a: 'h3' }, baseline, { a: { version: '1.0.1', hash: 'h2' } });
    expect(problems.join('\n')).toContain('run npm run build:registry');
  });

  it('treats no baseline as nothing to compare', () => {
    expect(checkVersions([item()], { a: 'h' }, null, { a: { version: '1.0.1', hash: 'h' } })).toEqual([]);
  });
});

describe('compareVersions', () => {
  it('orders x.y.z numerically', () => {
    expect(compareVersions('1.0.10', '1.0.9')).toBeGreaterThan(0);
    expect(compareVersions('1.2.0', '1.10.0')).toBeLessThan(0);
    expect(compareVersions('2.0.0', '2.0.0')).toBe(0);
  });
});
