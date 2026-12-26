import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withState,
} from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, catchError, filter, pipe, switchMap, tap } from 'rxjs';
import {
  ControlPlaneApiService,
  type PlatformOperatorDto,
} from '../../services/control-plane-api.service';

export interface OperatorRecord {
  id: string;
  email: string;
  initial: string;
  displayName: string;
  role: string;
  authMethod: string;
  status: string;
  statusVariant: 'success' | 'warning' | 'danger' | 'neutral';
  lastLoginAtUtc: string | null;
}

export interface OperatorsState {
  operators: OperatorRecord[];
  loading: boolean;
  error: string | null;
  lastLoadedAt: number | null;
}

export const OPERATORS_CACHE_TTL_MS = 60_000;

const initialState: OperatorsState = {
  operators: [],
  loading: false,
  error: null,
  lastLoadedAt: null,
};

function toOperatorRecord(dto: PlatformOperatorDto): OperatorRecord {
  const initial = (dto.displayName || dto.email || 'A')
    .trim()
    .charAt(0)
    .toUpperCase();
  const statusVariant: OperatorRecord['statusVariant'] =
    dto.status === 'ACTIVE'
      ? 'success'
      : dto.status === 'PENDING_ACTIVATION'
        ? 'warning'
        : dto.status === 'SUSPENDED'
          ? 'danger'
          : 'neutral';
  const authMethod = dto.mfaRequired
    ? dto.mfaEnrolled
      ? 'OIDC + MFA Enrolled'
      : 'OIDC + MFA Required'
    : 'OIDC';

  return {
    id: dto.id,
    email: dto.email,
    initial,
    displayName: dto.displayName,
    role: dto.role,
    authMethod,
    status: dto.status,
    statusVariant,
    lastLoginAtUtc: dto.lastLoginAtUtc
      ? new Date(dto.lastLoginAtUtc).toISOString().replace('T', ' ').slice(0, 16) +
        ' UTC'
      : null,
  };
}

/**
 * Tier 2 MFE-local store for Super Admin operators (ADR-006).
 * Uses @ngrx/signals with TTL caching and explicit invalidation.
 */
export const OperatorsStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => ({
    hasCache: computed(() => store.lastLoadedAt() !== null),
    operatorCount: computed(() => store.operators().length),
    isFresh: computed(() => {
      const loadedAt = store.lastLoadedAt();
      return loadedAt !== null && Date.now() - loadedAt < OPERATORS_CACHE_TTL_MS;
    }),
  })),
  withMethods((store, api = inject(ControlPlaneApiService)) => ({
    load: rxMethod<{ force?: boolean } | void>(
      pipe(
        filter((options) => {
          const force = options && typeof options === 'object' ? options.force : false;
          return Boolean(force) || !store.isFresh();
        }),
        tap(() => patchState(store, { loading: true, error: null })),
        switchMap(() =>
          api.getOperators().pipe(
            tap((rows) =>
              patchState(store, {
                operators: rows.map(toOperatorRecord),
                loading: false,
                error: null,
                lastLoadedAt: Date.now(),
              }),
            ),
            catchError((err: unknown) => {
              const message =
                err instanceof Error ? err.message : 'Failed to load operators';
              patchState(store, {
                loading: false,
                error: message,
              });
              return EMPTY;
            }),
          ),
        ),
      ),
    ),
    invalidate(): void {
      patchState(store, initialState);
    },
  })),
);
