import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { provideZonelessChangeDetection } from '@angular/core';
import { AuthService } from './auth.service';
import { AuthStateStore } from './auth-state.store';

describe('AuthService', () => {
  let service: AuthService;
  let store: AuthStateStore;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'login', component: class {} }]),
        AuthStateStore,
        AuthService,
      ],
    });

    service = TestBed.inject(AuthService);
    store = TestBed.inject(AuthStateStore);
    httpMock = TestBed.inject(HttpTestingController);
    store.clearSession();
  });

  it('should be created and start unauthenticated', () => {
    expect(service).toBeTruthy();
    expect(service.isAuthenticated()).toBe(false);
    expect(service.currentUser()).toBeNull();
  });

  it('should log in direct credentials and set active session in store', () => {
    let received: unknown;
    service
      .loginDirect({ identifier: 'admin@vialiq.local', password: 'password123' })
      .subscribe((session) => {
        received = session;
      });

    const req = httpMock.expectOne('/api/v1/auth/token');
    expect(req.request.method).toBe('POST');
    req.flush({
      accessToken: 'jwt-token-123',
      expiresAt: Date.now() + 60_000,
      user: {
        id: 'usr_1',
        email: 'admin@vialiq.local',
        name: 'Admin',
        roles: ['platform-alpha-admin'],
      },
    });

    expect(received).toBeTruthy();
    expect(service.isAuthenticated()).toBe(true);
    expect(service.currentUser()?.email).toBe('admin@vialiq.local');
    expect(service.token()).toBe('jwt-token-123');
    httpMock.verify();
  });

  it('should clear session on logout', () => {
    store.setSession({
      accessToken: 'token',
      expiresAt: Date.now() + 100000,
      user: {
        id: '1',
        email: 'test@vialiq.local',
        name: 'Tester',
        roles: [],
      },
    });

    expect(service.isAuthenticated()).toBe(true);
    service.logout();
    expect(service.isAuthenticated()).toBe(false);
    expect(service.currentUser()).toBeNull();
  });

  it('should logout and redirect to /login when the active session expires', () => {
    const router = TestBed.inject(Router);
    const navSpy = vi.spyOn(router, 'navigateByUrl');

    store.setSession({
      accessToken: 'expired-token',
      expiresAt: Date.now() - 1000,
      user: {
        id: '1',
        email: 'test@vialiq.local',
        name: 'Tester',
        roles: [],
      },
    });

    expect(service.isAuthenticated()).toBe(false);
    expect(service.currentUser()).toBeNull();
    expect(navSpy).toHaveBeenCalledWith('/login');
  });
});
