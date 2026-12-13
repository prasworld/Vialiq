import { Injectable, computed, signal } from '@angular/core';
import { AuthSession, AuthUser } from '../models/auth.models';

const SESSION_STORAGE_KEY = 'vi_auth_session';

@Injectable({
  providedIn: 'root',
})
export class AuthStateStore {
  private expiryTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly _session = signal<AuthSession | null>(this.loadInitialSession());

  /** Readonly signal of current session */
  readonly session = this._session.asReadonly();

  /** Signal: true if an active non-expired session exists */
  readonly isAuthenticated = computed(() => {
    const s = this._session();
    if (!s) return false;
    return s.expiresAt > Date.now();
  });

  /** Signal: current authenticated user profile */
  readonly currentUser = computed<AuthUser | null>(() => this._session()?.user ?? null);

  /** Signal: bearer token for HTTP authorization */
  readonly token = computed<string | null>(() => this._session()?.accessToken ?? null);

  /** Sets the active session and persists to sessionStorage */
  setSession(session: AuthSession): void {
    this._session.set(session);
    this.scheduleExpiry(session.expiresAt);
    try {
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
      }
    } catch {
      // In private browsing or storage quota exceeded, keep in-memory
    }
  }

  /** Clears the active session and removes from storage */
  clearSession(): void {
    if (this.expiryTimer !== null) {
      clearTimeout(this.expiryTimer);
      this.expiryTimer = null;
    }
    this._session.set(null);
    try {
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {
      // no-op
    }
  }

  private scheduleExpiry(expiresAt: number): void {
    if (this.expiryTimer !== null) {
      clearTimeout(this.expiryTimer);
      this.expiryTimer = null;
    }
    const remainingMs = expiresAt - Date.now();
    if (remainingMs <= 0) {
      this.clearSession();
      return;
    }
    this.expiryTimer = setTimeout(() => this.clearSession(), remainingMs);
  }

  private loadInitialSession(): AuthSession | null {
    if (typeof window === 'undefined') return null;
    try {
      const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return null;
      const parsed: AuthSession = JSON.parse(raw);
      if (parsed.expiresAt && parsed.expiresAt > Date.now()) {
        this.scheduleExpiry(parsed.expiresAt);
        return parsed;
      }
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    } catch {
      return null;
    }
  }
}
