---
description: Mandatory Conventional Commits formatting rules required for Nx Release and automated npm publishing across all @vialiq libraries.
---

# Conventional Commit Standards & Publishing Rules

All git commit messages in this repository MUST strictly follow the Conventional Commits specification. The automated release pipeline (`npx nx release version` in `.github/workflows/publish.yml`) parses commit messages using the standard conventional commits regex to calculate semantic version bumps and trigger npm publishing.

Failure to follow these rules will cause Nx to mark commits as `__INVALID__`, skip version bumps, and silently omit packages from npm publishing.

---

## 1. The Golden Rules: Mandatory Space and Required Project Scope

The two essential syntax requirements are:
1. **Mandatory Project Scope:** Because independent releases require `useCommitScope: true`, the project scope is mandatory.
2. **Mandatory Space After Colon:** The colon must be immediately followed by a space.

Format: `<type>(<project-scope>): <description>`

- ✅ **CORRECT (Space after colon + project scope):**
  - `feat(flux-ui): add float-button and divider styles`
  - `feat(web-components): add float-button component`
  - `fix(web-components): resolve outside click dismissal`
  - `refactor(flux-ui): standardize design tokens`
  - `fix(flux-ui,web-components): synchronize button active states`

- ❌ **INCORRECT (Breaks release pipeline):**
  - `feat: add float button` *(Unscoped &rarr; violates `useCommitScope: true` &rarr; package not bumped!)*
  - `feat:float button and divider` *(No space after colon &rarr; fails regex parser &rarr; evaluated as invalid type &rarr; version bump is skipped!)*
  - `fix:review comments` *(No space after colon &rarr; fails regex parser &rarr; skipped!)*
  - `fix : description` *(Space before colon &rarr; fails regex parser &rarr; skipped!)*
  - `Fix(flux-ui): float button` *(Matches regex with type `"Fix"`, but fails case-sensitive `config.types` lookup in `nx.json` &rarr; `config.types["Fix"]` is `undefined` &rarr; skipped!)*

---

## 2. Nx Release Engine & Validation Pipeline

Nx release versioning evaluates commits in two distinct phases:

### Phase A: Conventional Commit Regex Parsing
In Nx Release's git utility ([`packages/nx/src/command-line/release/utils/git.ts`](https://github.com/nrwl/nx/blob/master/packages/nx/src/command-line/release/utils/git.ts)):

```js
const ConventionalCommitRegex = /(?<type>[a-z]+)(\((?<scope>.+)\))?(?<breaking>!)?: (?<description>.+)/i;
```

If a commit message does not match this regex (e.g. missing space after colon like `feat:desc` or space before colon like `feat : desc`):
1. Nx assigns `type: '__INVALID__'`.
2. The commit cannot produce a semver bump.

### Phase B: Case-Sensitive Type Map Lookup
In Nx Release's semver utility ([`packages/nx/src/command-line/release/utils/semver.ts`](https://github.com/nrwl/nx/blob/master/packages/nx/src/command-line/release/utils/semver.ts)):

```js
const semverType = config.types[commit.type]?.semverBump;
```

Even though the regex parser uses `/i` (case-insensitive) and extracts `type: 'Fix'`, the property lookup `config.types[commit.type]` is standard, case-sensitive JavaScript. Because `nx.json` configures all commit types in lowercase (`feat`, `fix`, `refactor`, `perf`, `chore`), looking up `config.types["Fix"]` yields `undefined`, producing no version bump.

**Rule:** Always write commit types in all-lowercase (`feat:`, `fix:`, `refactor:`, `perf:`).

---

## 3. Supported Commit Types & Semver Bumps

Configured in [`nx.json`](../../nx.json) (under `release.conventionalCommits`):

| Type | Semver Bump | Triggers Publish? | Usage |
| :--- | :--- | :--- | :--- |
| `feat` | **Minor** (`0.28.0` &rarr; `0.29.0`) | **YES** | New features, components, capabilities |
| `fix` | **Patch** (`0.28.0` &rarr; `0.28.1`) | **YES** | Bug fixes, review remediations, lint fixes |
| `refactor` | **Patch** (`0.28.0` &rarr; `0.28.1`) | **YES** | Code restructuring without feature addition |
| `perf` | **Patch** (`0.28.0` &rarr; `0.28.1`) | **YES** | Performance enhancements |
| `chore` | **None** | **NO** | Tooling, dependencies, maintenance |
| `docs` | **None** | **NO** | Documentation updates only |
| `*!` / `BREAKING CHANGE:` | **Major** (`0.28.0` &rarr; `1.0.0`) | **YES** | Breaking API changes |

---

## 4. Mandatory Project Scoping (`useCommitScope: true`)

Because [`nx.json`](../../nx.json) configures `"projectsRelationship": "independent"` and `"useCommitScope": true`, **the project scope is required in every commit message**.

Do not omit the project scope. In this repository, an unscoped commit (e.g. `feat: ...`) can leave affected independent libraries without a release bump.

### Valid Project Scopes
The scope must match the target Nx project name:
- `@vialiq/flux-ui` &rarr; `(flux-ui)`
- `@vialiq/web-components` &rarr; `(web-components)`
- `@vialiq/state-fp` &rarr; `(state-fp)`
- `@vialiq/automapper` &rarr; `(automapper)`
- `@vialiq/icons` &rarr; `(icons)`

### Multi-Project Commits
If a single commit touches multiple libraries, you must list all affected project names separated by commas:
- ✅ `feat(flux-ui,web-components): add float-button component and styling`
- ❌ `feat: add float-button component and styling` *(Unscoped — violates `useCommitScope: true` requirement)*
- ❌ `feat(web-components): add float-button component and styling` *(Touches both `flux-ui` and `web-components`, but omits `flux-ui` from scope &rarr; `flux-ui` will not receive a direct feature bump)*

---

## 5. Pre-Merge Verification Checklist

Before pushing commits to a PR or merging to `master`:
1. [ ] Check `git log -n <count> --oneline` to ensure every commit has `: ` (colon + space).
2. [ ] Ensure every commit includes a valid project scope (e.g. `(flux-ui)`, `(web-components)`, or `(flux-ui,web-components)`).
3. [ ] Ensure type is lowercase (`feat:`, `fix:`, `refactor:`, `perf:`).
4. [ ] If changes were made to `libs/flux-ui`, ensure at least one commit includes `feat(flux-ui):` or `fix(flux-ui):`.
5. [ ] Run `npx nx release version --dry-run` to verify that all intended libraries show a pending semver bump.
