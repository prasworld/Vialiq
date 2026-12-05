/**
 * get-releasable-projects.mjs
 *
 * Outputs a comma-separated list of Nx release projects that have at least one
 * direct bumping commit touching their library folder since their latest git tag.
 *
 * Nx's affected graph marks dependent libraries (e.g. web-components via its
 * peerDependency on flux-ui) as affected by dependency commits and turns
 * out-of-scope commits into patch bumps when useCommitScope is enabled, even
 * with updateDependents: "never". Filtering nx release version to projects with
 * direct bumping changes prevents empty cascade releases.
 *
 * Usage:
 *   node tools/scripts/get-releasable-projects.mjs
 */

import { execFileSync } from 'node:child_process';
import { readFileSync, realpathSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { getLatestTagVersion } from './sync-peer-deps.mjs';

const defaultWorkspaceRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../');
const COMMIT_HEADER_RE = /^([a-zA-Z0-9_-]+)(?:\(([^)]+)\))?(!)?:\s/;
const BREAKING_BODY_RE = /(?:^|\r?\n)BREAKING[ -]CHANGE:\s/;
const BUMPING_SEMVER_LEVELS = new Set(['major', 'minor', 'patch']);

/**
 * Parse a conventional commit subject and body for type, scopes, and breaking status.
 */
export function parseConventionalCommit(subject, body = '') {
  const match = COMMIT_HEADER_RE.exec(subject.trim());
  if (!match) return null;

  const [, type, rawScope = '', bang] = match;
  const scopes = rawScope
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const isBreaking = Boolean(bang) || BREAKING_BODY_RE.test(body);

  return { type, scopes, isBreaking };
}

/**
 * Return true if commits touching `libs/<projectName>` since `<projectName>@<tag>`
 * include at least one direct bumping commit for `projectName`.
 */
export function hasDirectBumpingCommit(projectName, conventionalCommitsConfig, rootDir = defaultWorkspaceRoot, headRef = 'HEAD') {
  const latestVersion = getLatestTagVersion(projectName, rootDir, { mergedRef: headRef });
  const revRange = latestVersion ? `${projectName}@${latestVersion}..${headRef}` : headRef;
  const projectPath = join('libs', projectName);

  const raw = execFileSync(
    'git',
    ['log', revRange, '--format=%s%x00%b%x1e', '--', projectPath],
    { cwd: rootDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  );

  if (!raw.trim()) return false;

  const useCommitScope = conventionalCommitsConfig?.useCommitScope ?? true;
  const typesConfig = conventionalCommitsConfig?.types ?? {};

  for (const record of raw.split('\x1e')) {
    const trimmed = record.trim();
    if (!trimmed) continue;

    const [subject = '', body = ''] = record.split('\x00');
    const parsed = parseConventionalCommit(subject, body);
    if (!parsed) continue;

    if (useCommitScope && parsed.scopes.length > 0 && !parsed.scopes.includes(projectName)) {
      continue;
    }

    if (parsed.isBreaking) return true;

    const typeEntry = typesConfig[parsed.type];
    const semverBump =
      typeEntry === true
        ? 'patch'
        : typeEntry && typeof typeEntry === 'object'
          ? typeEntry.semverBump
          : undefined;

    if (BUMPING_SEMVER_LEVELS.has(semverBump)) {
      return true;
    }
  }

  return false;
}

/**
 * Resolve all release projects in nx.json with direct bumping commits.
 */
export function getReleasableProjects(rootDir = defaultWorkspaceRoot, headRef = 'HEAD') {
  const nxConfig = JSON.parse(readFileSync(join(rootDir, 'nx.json'), 'utf8'));
  const projects = nxConfig.release?.projects ?? [];
  const conventionalCommitsConfig = nxConfig.release?.conventionalCommits ?? {};

  return projects.filter((projectName) =>
    hasDirectBumpingCommit(projectName, conventionalCommitsConfig, rootDir, headRef),
  );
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
  process.stdout.write(getReleasableProjects().join(','));
}
