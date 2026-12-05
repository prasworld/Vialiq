/**
 * recover-unpublished-tags.mjs
 *
 * Detects release projects whose latest `<lib>@<version>` git tag already exists
 * in history (e.g. pushed by a prior run or manually) but whose tarball was not
 * yet published to npm, and prepares their on-disk package.json version so
 * workflow_dispatch retries can build and publish them.
 *
 * Outputs a comma-separated list of recovered project names to stdout.
 *
 * Usage:
 *   node tools/scripts/recover-unpublished-tags.mjs [pre-versions-json-path]
 */

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { getLatestTagVersion } from './sync-peer-deps.mjs';

const defaultWorkspaceRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../');
const NOT_FOUND_RE = /\bE404\b|404 Not Found|No match found for version/i;

function readProcessStream(stream) {
  if (!stream) return '';
  return Buffer.isBuffer(stream) ? stream.toString('utf8') : String(stream);
}

/**
 * Query npm to determine whether `<pkgName>@<version>` is already published.
 * Returns true if present, false only on registry 404 / missing version, and
 * throws on network, auth, or other registry errors so CI fails loudly.
 */
export function isNpmVersionPublished(pkgName, version, { exec = execFileSync } = {}) {
  try {
    const stdout = exec('npm', ['view', `${pkgName}@${version}`, 'version', '--json'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return Boolean(readProcessStream(stdout).trim());
  } catch (err) {
    const stdout = readProcessStream(err?.stdout);
    const stderr = readProcessStream(err?.stderr);

    if (stdout.trim()) {
      try {
        const parsed = JSON.parse(stdout);
        if (parsed?.error?.code === 'E404') {
          return false;
        }
      } catch {
        // Fall through to text matching when npm output is not JSON.
      }
    }

    if (NOT_FOUND_RE.test(stdout) || NOT_FOUND_RE.test(stderr)) {
      return false;
    }

    const detail = (stderr || stdout || (err instanceof Error ? err.message : String(err))).trim();
    throw new Error(`Failed to verify npm publication status for ${pkgName}@${version}: ${detail}`);
  }
}

/**
 * Return changed file paths under `libs/<lib>` between `tag` and `headRef`.
 */
export function getPackageChangesSinceTag(lib, tag, headRef = 'HEAD', rootDir = defaultWorkspaceRoot) {
  const stdout = execFileSync(
    'git',
    ['diff', '--name-only', `${tag}..${headRef}`, '--', join('libs', lib)],
    { cwd: rootDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  );
  return stdout
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

/**
 * Check release projects not bumped in this run; if their latest git tag on
 * `headRef` is not yet published on npm, verify the library has not changed
 * since the tag, write the tagged version into its working-tree `package.json`,
 * and return its project name.
 */
export function recoverUnpublishedTags({
  preVersionsPath = '/tmp/pre-versions.json',
  rootDir = defaultWorkspaceRoot,
  headRef = 'HEAD',
  checkPublished = isNpmVersionPublished,
  dryRun = false,
} = {}) {
  const nxConfig = JSON.parse(readFileSync(join(rootDir, 'nx.json'), 'utf8'));
  const projects = nxConfig.release?.projects ?? [];
  const preVersions =
    preVersionsPath && existsSync(preVersionsPath)
      ? JSON.parse(readFileSync(preVersionsPath, 'utf8'))
      : null;

  const recovered = [];

  for (const lib of projects) {
    const pkgPath = join(rootDir, 'libs', lib, 'package.json');
    if (!existsSync(pkgPath)) continue;

    const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
    if (!pkg.name) continue;

    // Projects bumped earlier in this run by `nx release version` are already
    // staged in-memory on disk and queued for build/publish.
    if (preVersions && pkg.version !== preVersions[lib]) {
      continue;
    }

    const tagVersion = getLatestTagVersion(lib, rootDir, { mergedRef: headRef });
    if (!tagVersion) continue;

    if (checkPublished(pkg.name, tagVersion)) {
      continue;
    }

    const tag = `${lib}@${tagVersion}`;
    const changedFiles = getPackageChangesSinceTag(lib, tag, headRef, rootDir);
    if (changedFiles.length > 0) {
      throw new Error(
        `Cannot recover ${tag}: ${join('libs', lib)} has post-tag changes (${changedFiles.join(', ')}). Check out ${tag} directly to publish it, or release a new version.`,
      );
    }

    console.error(`Recovering ${tag} (${pkg.name}@${tagVersion} is tagged in git but not published on npm)`);
    if (!dryRun && pkg.version !== tagVersion) {
      pkg.version = tagVersion;
      writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
    }
    recovered.push(lib);
  }

  return recovered;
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
  const [, , preVersionsPath] = process.argv;
  const recovered = recoverUnpublishedTags(preVersionsPath ? { preVersionsPath } : undefined);
  process.stdout.write(recovered.join(','));
}
