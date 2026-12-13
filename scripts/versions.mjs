// Versions of registry items. Each meta file has a semver `version` and a
// `changelog` (newest first). registry/versions.lock.json records, per item,
// the version and a hash of its files. A version counts as released once the
// lock is committed: the baseline is the lock in git HEAD. Changing an item's
// files without moving its version past the baseline is a problem; after a
// bump, you can keep editing until you commit.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

export const LOCK_PATH = 'registry/versions.lock.json';
const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** sha256 of an item's files, in order, with line endings normalised. */
export function hashItem(item, root) {
  const h = crypto.createHash('sha256');
  item.files.forEach((rel, i) => {
    if (i > 0) h.update('\n\0\n');
    h.update(fs.readFileSync(path.join(root, 'registry', rel), 'utf8').replace(/\r\n/g, '\n'));
  });
  return h.digest('hex');
}

/** The lock as last committed, or null without git or a committed lock. */
export function readBaseline(root) {
  try {
    const text = execFileSync('git', ['show', `HEAD:${LOCK_PATH}`], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export function readLock(root) {
  const file = path.join(root, LOCK_PATH);
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
}

/** Negative, zero or positive, like a sort comparator. Both must be x.y.z. */
export function compareVersions(a, b) {
  const pa = a.match(SEMVER).slice(1).map(Number);
  const pb = b.match(SEMVER).slice(1).map(Number);
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i] - pb[i];
  return 0;
}

/** The lock to write: baseline entries for unchanged versions, fresh hashes for bumped or new items. */
export function nextLock(items, hashes, baseline) {
  const lock = {};
  for (const item of [...items].sort((a, b) => a.name.localeCompare(b.name))) {
    const base = baseline?.[item.name];
    lock[item.name] = base && base.version === item.version ? base : { version: item.version, hash: hashes[item.name] };
  }
  return lock;
}

/** Problems with items' versions and changelogs, each "<name>: ...". */
export function checkVersions(items, hashes, baseline, working) {
  const problems = [];
  for (const item of items) {
    const bad = (msg) => problems.push(`${item.name}: ${msg}`);
    if (typeof item.version !== 'string' || !SEMVER.test(item.version)) {
      bad(`version must be x.y.z (got ${JSON.stringify(item.version)})`);
      continue;
    }
    const log = item.changelog;
    if (!Array.isArray(log) || !log.length) bad('needs a changelog with at least one entry');
    else {
      if (log[0].version !== item.version) bad(`the first changelog entry must be for ${item.version} (got ${log[0].version})`);
      log.forEach((e, i) => {
        if (!SEMVER.test(e.version ?? '')) bad(`changelog version ${JSON.stringify(e.version)} must be x.y.z`);
        else if (i > 0 && SEMVER.test(log[i - 1].version ?? '') && compareVersions(log[i - 1].version, e.version) <= 0)
          bad('changelog entries must be newest first, one per version');
        if (!DATE.test(e.date ?? '')) bad(`changelog ${e.version}: date must be YYYY-MM-DD`);
        if (!Array.isArray(e.changes) || !e.changes.length) bad(`changelog ${e.version}: changes must list at least one line`);
      });
    }

    const base = baseline?.[item.name];
    if (base && SEMVER.test(base.version)) {
      const order = compareVersions(item.version, base.version);
      if (order < 0) bad(`version went down (${base.version} -> ${item.version})`);
      else if (order === 0 && base.hash !== hashes[item.name]) bad('changed: bump its version and add a changelog entry');
    }
    const entry = working[item.name];
    if (!entry || entry.version !== item.version || (entry.version !== base?.version && entry.hash !== hashes[item.name]))
      bad('versions lock is stale (run npm run build:registry)');
  }
  return problems;
}
