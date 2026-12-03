/**
 * sync-peer-deps.mjs
 *
 * Resolves the latest version of each @vialiq/* peer dependency using the
 * higher of its local package.json version and its latest <lib>@* git tag,
 * then patches the peer dependency range in the built package.json before
 * publishing.
 *
 * Because nx release uses currentVersionResolver: "git-tag" with git.commit:
 * false, unbumped sibling libraries keep older versions in their checked-in
 * package.json. Comparing against git tags prevents peer ranges from regressing
 * when only a subset of libraries is released.
 *
 * Usage:
 *   node tools/scripts/sync-peer-deps.mjs <dist-package-json-path>
 *
 * Example:
 *   node tools/scripts/sync-peer-deps.mjs dist/libs/web-components/package.json
 */

import { execFileSync } from 'node:child_process';
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import semver from 'semver';

// Resolve workspace root relative to this script's location
// (tools/scripts/sync-peer-deps.mjs → ../../ = workspace root).
// Note: distPkgPath is used as-provided by the caller. If passed as a
// relative path it must be relative to the caller's cwd, not this script.
const defaultWorkspaceRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../');

/**
 * Find the highest valid SemVer version among `<libName>@*` git tags.
 * Returns null when no matching tags exist or git metadata is unavailable.
 */
export function getLatestTagVersion(libName, rootDir = defaultWorkspaceRoot, { mergedRef } = {}) {
  const prefix = `${libName}@`;
  const args = ['tag', '-l', `${prefix}*`];
  if (mergedRef) {
    args.push('--merged', mergedRef);
  }
  let stdout;
  try {
    stdout = execFileSync('git', args, {
      cwd: rootDir,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`  Warning: Could not read git tags for ${libName} (${message}); falling back to local manifest version.`);
    return null;
  }

  let best = null;
  for (const line of stdout.split(/\r?\n/)) {
    const tag = line.trim();
    if (!tag.startsWith(prefix)) continue;

    const raw = tag.slice(prefix.length);
    const parsed = semver.parse(raw);
    if (!parsed) continue;

    if (!best || semver.gt(parsed, best.parsed)) {
      best = { raw, parsed };
    }
  }

  return best ? best.raw : null;
}

/**
 * Resolve the effective version of a sibling library by taking the higher of
 * its on-disk package.json version (which reflects in-flight bumps) and its
 * latest git release tag.
 */
export function resolvePeerVersion(libName, localPkgPath, rootDir = defaultWorkspaceRoot) {
  const localPkg = JSON.parse(readFileSync(localPkgPath, 'utf8'));
  const { version: rawVersion } = localPkg;
  if (typeof rawVersion !== 'string' || rawVersion.trim() === '') {
    throw new Error(`Invalid or missing version in ${localPkgPath}`);
  }

  const diskVersion = rawVersion.trim();
  const diskParsed = semver.parse(diskVersion);
  if (!diskParsed) {
    throw new Error(`Could not parse valid semver from "${diskVersion}" in ${localPkgPath}`);
  }

  const tagVersion = getLatestTagVersion(libName, rootDir);
  if (tagVersion && semver.gt(tagVersion, diskParsed)) {
    return { version: tagVersion, source: 'git tag' };
  }

  return { version: diskVersion, source: 'local manifest' };
}

/**
 * Convert a concrete SemVer version string into the published peer range.
 * For 0.0.x packages, ^ locks to an exact patch (^0.0.2 = >=0.0.2 <0.0.3),
 * so we emit >=version <0.1.0 to allow compatible patches in the same family.
 * Exact strings (including prerelease tags) are preserved for NPM semver matching.
 */
export function toPeerRange(version) {
  const parsed = semver.parse(version);
  if (!parsed) {
    throw new Error(`Could not parse valid semver from "${version}"`);
  }

  return parsed.major === 0 && parsed.minor === 0 ? `>=${version} <0.1.0` : `^${version}`;
}

/**
 * Patch @vialiq/* peerDependencies in the built package.json file.
 */
export function syncPeerDeps(distPkgPath, rootDir = defaultWorkspaceRoot) {
  let distPkg;
  try {
    distPkg = JSON.parse(readFileSync(distPkgPath, 'utf8'));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`  Error: Could not read or parse dist package.json at '${distPkgPath}': ${message}`);
    process.exit(1);
  }

  let changed = false;

  if (distPkg.peerDependencies) {
    for (const dep of Object.keys(distPkg.peerDependencies)) {
      if (!dep.startsWith('@vialiq/')) continue;

      const libName = dep.replace('@vialiq/', '');
      const localPath = join(rootDir, 'libs', libName, 'package.json');

      try {
        const { version, source } = resolvePeerVersion(libName, localPath, rootDir);
        const range = toPeerRange(version);

        if (distPkg.peerDependencies[dep] !== range) {
          console.log(`  ${dep}: ${distPkg.peerDependencies[dep]} → ${range} (from ${source})`);
          distPkg.peerDependencies[dep] = range;
          changed = true;
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(`  Error: Failed to resolve peer dependency ${dep}.`);
        console.error(`  Could not read or parse ${localPath}: ${message}`);
        process.exit(1);
      }
    }
  }

  if (changed) {
    writeFileSync(distPkgPath, JSON.stringify(distPkg, null, 2) + '\n');
    console.log(`Peer deps synced in ${distPkgPath}`);
  } else {
    console.log(`Peer deps already up to date in ${distPkgPath}`);
  }
}

const isCli = (() => {
  if (!process.argv[1]) return false;
  try {
    return pathToFileURL(realpathSync(process.argv[1])).href === import.meta.url;
  } catch {
    return false;
  }
})();

if (isCli) {
  const [, , distPkgPath] = process.argv;
  if (!distPkgPath) {
    console.error('Usage: node tools/scripts/sync-peer-deps.mjs <dist-package-json-path>');
    process.exit(1);
  }
  syncPeerDeps(distPkgPath);
}
