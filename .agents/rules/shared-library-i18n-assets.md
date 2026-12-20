---
description: Standard for HTTP-loaded JSON i18n translation catalogs in shared @vialiq/* libraries (Option B).
---

# Shared Library i18n Assets Standard

All shared frontend libraries that render user-facing text **must** store translations as external JSON catalogs loaded via `vi18n` (`provideTranslations`), rather than embedding hardcoded `AUTH_EN` / `AUTH_FR` objects in TypeScript files.

## 1. Directory Layout (Library)

```text
libs/<lib-name>/assets/i18n/<namespace>/
├── en.json
└── fr.json
```

Example (`@vialiq/platform-auth`):
```text
libs/platform-auth/assets/i18n/platform-auth/
├── en.json
└── fr.json
```

- Use one namespace per library, matching the Nx library name (e.g. `platform-auth`).
- Export `export const <LIB>_I18N_NAMESPACE = '<namespace>';` from the library.

## 2. Package Assets (`ng-package.json`)

Expose the `assets/` folder in `libs/<lib-name>/ng-package.json` so built/published packages ship the JSON catalogs:

```json
{
  "assets": ["assets"]
}
```

## 3. Component Namespace Scoping

Every standalone component inside the library that uses `TranslatePipe` (`| translate`) **must** scope itself to the library namespace via component-level DI:

```ts
@Component({
  providers: [{ provide: MFE_NAMESPACE, useValue: <LIB>_I18N_NAMESPACE }],
})
```

This guarantees keys resolve inside the library's namespace even when a host app provides a different `MFE_NAMESPACE`.

## 4. Provider Registration

Inside the library's `provide<Lib>()` helper, register the namespace with `provideTranslations()` from `@vialiq/utilities` (`provideTranslations` uses `multi: true`, so multiple libraries and the host app coexist cleanly):

```ts
provideTranslations({
  namespace: <LIB>_I18N_NAMESPACE,
  baseUrl: '/assets/i18n/<namespace>',
  eager: true,
})
```

## 5. Host Application Asset Mapping (`project.json`)

Each host app consuming the library copies the library's JSON catalogs into `/assets/i18n/<namespace>` inside its `build.options.assets` array:

```json
{
  "glob": "**/*",
  "input": "libs/<lib-name>/assets/i18n/<namespace>",
  "output": "assets/i18n/<namespace>"
}
```

## 6. Unit Testing

In `libs/<lib-name>/src/test-setup.ts`, load the JSON catalog(s) into the `vi18n` singleton (`engine.register(<namespace>, 'en', enJson)`) so component tests run synchronously without HTTP mocking. Do **not** duplicate translation strings inside TypeScript source files.
