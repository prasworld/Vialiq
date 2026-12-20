import { Injectable, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, timeout } from 'rxjs';
import { AuthSession, LoginCredentials } from '../models/auth.models';
import { AuthStateStore } from './auth-state.store';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly authStore = inject(AuthStateStore);

  readonly isAuthenticated = this.authStore.isAuthenticated;
  readonly currentUser = this.authStore.currentUser;
  readonly session = this.authStore.session;
  readonly token = this.authStore.token;

  private loginSeq = 0;

  constructor() {
    this.authStore.sessionExpired$
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.logout());
  }

  /**
   * Invalidates any in-flight login requests so late responses cannot overwrite session state.
   */
  cancelPendingLogins(): void {
    this.loginSeq++;
  }

  /**
   * Authenticates user with username/password (and optional TOTP code) credentials.
   */
  loginDirect(credentials: LoginCredentials & { totpCode?: string }): Observable<AuthSession> {
    const attemptSeq = ++this.loginSeq;
    const payload = {
      username: credentials.identifier,
      password: credentials.password,
      ...(credentials.totpCode ? { totpCode: credentials.totpCode } : {}),
    };

    return this.http.post<AuthSession>('/api/v1/auth/token', payload).pipe(
      timeout(10_000),
      tap((session) => {
        if (attemptSeq === this.loginSeq) {
          this.authStore.setSession(session);
        }
      }),
    );
  }

  /**
   * Clears the active session and navigates to the login screen.
   */
  logout(redirectUrl = '/login'): void {
    this.cancelPendingLogins();
    this.authStore.clearSession();
    this.router.navigateByUrl(redirectUrl);
  }
}
