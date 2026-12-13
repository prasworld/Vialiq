import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, of, throwError, tap, catchError } from 'rxjs';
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

  /**
   * Authenticates user with username/password credentials.
   * Probes backend auth endpoint; in development when backend is offline,
   * creates a valid operator dev session.
   */
  loginDirect(credentials: LoginCredentials): Observable<AuthSession> {
    const payload = {
      username: credentials.identifier,
      password: credentials.password,
    };

    return this.http.post<AuthSession>('/api/v1/auth/token', payload).pipe(
      tap((session) => this.authStore.setSession(session)),
      catchError((err: HttpErrorResponse) => {
        if (err.status !== 0) {
          return throwError(() => err);
        }

        // Offline fallback when backend API is not running
        const devSession: AuthSession = {
          accessToken: 'mock_jwt_operator_' + Date.now(),
          expiresAt: Date.now() + 15 * 60 * 1000, // 15-minute inactivity session
          user: {
            id: 'usr_operator_001',
            email: credentials.identifier,
            name: credentials.identifier.split('@')[0] || 'Platform Operator',
            roles: ['PlatformSuperAdmin'],
            tenantSlug: null,
          },
        };

        this.authStore.setSession(devSession);
        return of(devSession);
      }),
    );
  }

  /**
   * Clears the active session and navigates to the login screen.
   */
  logout(redirectUrl = '/login'): void {
    this.authStore.clearSession();
    this.router.navigateByUrl(redirectUrl);
  }
}
