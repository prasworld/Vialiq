import { DestroyRef, Injectable, ProviderToken, computed, inject, signal } from '@angular/core';
import { Subject } from 'rxjs';
import { createAngularAdapter } from '@vialiq/state-fp/adapter';
import {
  Command,
  DomainEvent,
  command,
  createCommandHandler,
  createEventApplier,
  createKernel,
  defineAtom,
  domainEvent,
  ok,
} from '@vialiq/state-fp/kernel';
import { AuthSession, AuthUser } from '../models/auth.models';

type AuthSessionState = AuthSession | null;

const authSessionAtom = defineAtom<AuthSessionState>({
  key: 'vi/platform-auth/session',
  initialState: null,
});

const SET_SESSION_CMD = 'vi/platform-auth/setSession';
const CLEAR_SESSION_CMD = 'vi/platform-auth/clearSession';
const SESSION_SET_EVT = 'vi/platform-auth/sessionSet';
const SESSION_CLEARED_EVT = 'vi/platform-auth/sessionCleared';

type SetSessionCommand = Command<typeof SET_SESSION_CMD, { session: AuthSession }>;
type SessionSetEvent = DomainEvent<typeof SESSION_SET_EVT, { session: AuthSession }>;

const setSessionHandler = createCommandHandler<AuthSessionState, Command>({
  commandType: SET_SESSION_CMD,
  handle: (_state, cmd) =>
    ok([domainEvent(SESSION_SET_EVT, (cmd as SetSessionCommand).payload)]),
});

const clearSessionHandler = createCommandHandler<AuthSessionState, Command>({
  commandType: CLEAR_SESSION_CMD,
  handle: () => ok([domainEvent(SESSION_CLEARED_EVT, {})]),
});

const authApplier = createEventApplier<AuthSessionState>({
  [SESSION_SET_EVT]: (_state, event) => (event as SessionSetEvent).payload.session,
  [SESSION_CLEARED_EVT]: () => null,
});

const ngAdapter = createAngularAdapter({
  signal,
  inject: <T>(token: unknown) => inject(token as ProviderToken<T>),
  DestroyRef,
});

function createAuthKernel() {
  const kernel = createKernel();
  kernel.register(authSessionAtom, setSessionHandler, authApplier);
  kernel.register(authSessionAtom, clearSessionHandler, authApplier);
  return kernel;
}

/**
 * Memory-only authentication session store backed by `@vialiq/state-fp`.
 * Access and refresh tokens remain strictly in JS heap memory (never persisted
 * to sessionStorage, localStorage, or IndexedDB) to prevent XSS exfiltration.
 */
@Injectable({
  providedIn: 'root',
})
export class AuthStateStore {
  private readonly kernel = createAuthKernel();
  private readonly sessionExpiredSubject = new Subject<void>();
  private expiryTimer: ReturnType<typeof setTimeout> | null = null;

  /** Emits when the active session expires automatically */
  readonly sessionExpired$ = this.sessionExpiredSubject.asObservable();

  /** Readonly signal of current session */
  readonly session = ngAdapter.toSignal(authSessionAtom, this.kernel);

  /** Signal: true if an active non-expired session exists */
  readonly isAuthenticated = computed(() => {
    const s = this.session();
    if (!s) return false;
    return s.expiresAt > Date.now();
  });

  /** Signal: current authenticated user profile */
  readonly currentUser = computed<AuthUser | null>(() => this.session()?.user ?? null);

  /** Signal: bearer token for HTTP authorization */
  readonly token = computed<string | null>(() => this.session()?.accessToken ?? null);

  /** Sets the active session in memory and schedules automatic expiry cleanup */
  setSession(session: AuthSession): void {
    const sessionId = session.sessionId ?? createSessionId();
    const identifiedSession: AuthSession = { ...session, sessionId };
    this.kernel.execute(authSessionAtom, command(SET_SESSION_CMD, { session: identifiedSession }));
    this.scheduleExpiry(sessionId, identifiedSession.expiresAt);
  }

  /** Clears the active in-memory session and cancels any pending expiry timer */
  clearSession(): void {
    if (this.expiryTimer !== null) {
      clearTimeout(this.expiryTimer);
      this.expiryTimer = null;
    }
    this.kernel.execute(authSessionAtom, command(CLEAR_SESSION_CMD, {}));
  }

  private scheduleExpiry(sessionId: string, expiresAt: number): void {
    if (this.expiryTimer !== null) {
      clearTimeout(this.expiryTimer);
      this.expiryTimer = null;
    }
    const remainingMs = expiresAt - Date.now();
    if (remainingMs <= 0) {
      if (this.session()?.sessionId === sessionId) {
        this.clearSession();
        this.sessionExpiredSubject.next();
      }
      return;
    }
    this.expiryTimer = setTimeout(() => {
      if (this.session()?.sessionId === sessionId) {
        this.clearSession();
        this.sessionExpiredSubject.next();
      }
    }, remainingMs);
  }
}

function createSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
