---
description: Mandatory 3-tier frontend state management strategy (Signals, @ngrx/signals per MFE, @vialiq/state-fp for cross-MFE shared contracts only).
---

# Frontend State Management Strategy (ADR-006)

Follow the strict 3-tier state boundary across all frontend apps, MFEs, and libraries:

1. **Tier 1 — Local / View State (Default):**
   - Use Angular `signal()`, `computed()`, `linkedSignal()`, and `rxResource()`.
   - Keep RxJS at async I/O boundaries (`HttpClient`, interceptors, cancellation, debouncing, timers).
   - Do **not** wrap simple read-only views in a store.

2. **Tier 2 — MFE-Local Structured State & Caching:**
   - **Angular MFEs:** Use **`@ngrx/signals` (`signalStore`)** — **NOT** classic `@ngrx/store`.
   - **Future React / Vue MFEs:** Use their own idiomatic local store (e.g., Zustand, Pinia).
   - Use only when a feature needs cross-route caching, entities, optimistic updates, or multi-method orchestration.
   - Always expose `invalidate()` / reset methods for logout and tenant/study switching.
   - **Never** cache immutable compliance/audit logs across navigations.
   - Re-evaluate client-side data caching when backend endpoints are already served from Redis.

3. **Tier 3 — Cross-MFE & Cross-Framework Shared Contracts:**
   - Use **`@vialiq/state-fp`** strictly for shared cross-MFE / cross-framework contracts (e.g., `@vialiq/platform-auth` session, active tenant/study context, shell ↔ remote events, offline/conflict-sync).
   - **Hard rule:** If state is only read/written by one MFE, it **must not** enter `@vialiq/state-fp`.

Reference: [ADR-006: Frontend State Management Strategy](../../docs/adr/006-frontend-state-management-strategy.md).
