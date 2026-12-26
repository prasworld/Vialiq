# ADR-006: Frontend State Management Strategy (3-Tier Boundary)

- **Status:** Accepted
- **Date:** 2026-12-26
- **Context:** Vialiq Nx monorepo (Angular 21 zoneless, Module Federation MFEs, Lit web components, future React/Vue MFEs, Redis-cached backend APIs)

---

## Context

The workspace runs **zoneless Angular 21** (`provideZonelessChangeDetection()`) with standalone components, Module Federation MFEs, shared Lit web components (`@vialiq/web-components`), and an internal functional state library (`@vialiq/state-fp`).

While `@vialiq/state-fp` is feature-rich on paper (kernel, commands, events, queries, sync, devtools, multi-framework adapters), its real-world adoption in production applications is currently limited to `@vialiq/platform-auth` (`auth-state.store.ts`). Meanwhile, we want:

1. Rich, well-documented tooling and debugging for MFE-local state.
2. Minimal blast radius for `@vialiq/state-fp`.
3. Autonomy for future **React** or **Vue** MFEs to adopt their own local state libraries (e.g., Zustand, Pinia).
4. Avoidance of unnecessary double-caching when the backend already serves fast responses from **Redis**.

---

## Decision

We adopt a strict **3-tier frontend state management boundary**:

### Tier 1 — Local / View State (Default)
- **Tools:** Angular `signal()`, `computed()`, `linkedSignal()`, and `rxResource()`.
- **Use for:** Component-local UI state, derived view values, responsive UI toggles, and simple read-only API fetches that do not need client-side caching across routes.
- **RxJS** stays at the async I/O boundary (`HttpClient`, interceptors, timers, cancellation, debouncing).

### Tier 2 — MFE-Local Structured State & Caching
- **Tools:**
  - **Angular MFEs:** `@ngrx/signals` (`signalStore`) — **NOT** classic `@ngrx/store`.
  - **Future React / Vue MFEs:** Each MFE owns its own idiomatic local store (e.g., Zustand, Pinia).
- **Use for:** Stateful feature domains inside a single MFE that genuinely need caching across routes/tabs, entities, optimistic updates, or multi-method orchestration.
- **Explicit rules:**
  - Do **not** wrap simple CRUD pages in a store when `rxResource()` suffices.
  - Never leak MFE-private state into `@vialiq/state-fp`.
  - Always provide `invalidate()` / reset hooks for logout and tenant/study switching.
  - Do **not** cache immutable compliance/audit records across navigations — fetch fresh from the ledger.

### Tier 3 — Cross-MFE & Cross-Framework Shared Contracts
- **Tool:** `@vialiq/state-fp` (existing adapters for Angular, Lit, React, vanilla).
- **Use for:** **Strictly** shared cross-MFE and cross-framework contracts (e.g., auth session in `@vialiq/platform-auth`, active tenant/study context, shell ↔ remote events, and future offline/conflict-sync domains).
- **Boundary rule:** *If state is only read and written by a single MFE, it must never enter `@vialiq/state-fp`.*

---

## Redis Server Cache vs Client-Side Store

- **Redis (server-side):** Reduces database load and API latency across all users and browser tabs. Clients still pay a network round-trip per request.
- **Client-side store (`@ngrx/signals`):** Eliminates redundant round-trips within an active session/MFE, holds client-only UI working state (filters, selection, drafts), and prevents flicker across tab/route switches.
- Re-evaluate whether data caching in a UI store is needed on a per-feature basis once Redis caching is in place for that endpoint.

---

## Pilot

- Pilot `@ngrx/signals` (`signalStore`) on the `operators` feature in `apps/platform/super-admin` (`OperatorsStore`) with TTL caching, loading/error signals, and explicit `invalidate()`.

---

## Consequences

- **Positive:**
  - Zero global action-type collisions across Module Federation remotes.
  - Native zoneless Angular compatibility without classic Redux boilerplate.
  - Clear migration path for future React/Vue MFEs.
  - Minimal blast radius for `@vialiq/state-fp`.
- **Trade-offs:**
  - Two state APIs exist in Angular MFEs (`signalStore` for local features, `state-fp` for shared contracts), so the boundary rule must be enforced in code reviews.
