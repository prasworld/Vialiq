import { TestBed } from '@angular/core/testing';
import { Router, RouterStateSnapshot, ActivatedRouteSnapshot } from '@angular/router';
import { provideZonelessChangeDetection } from '@angular/core';
import { platformAuthGuard } from './platform-auth.guard';
import { AuthStateStore } from '../services/auth-state.store';

describe('platformAuthGuard', () => {
  let authStore: AuthStateStore;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        AuthStateStore,
        {
          provide: Router,
          useValue: {
            createUrlTree: (commands: any[], extras: any) => ({
              commands,
              extras,
            }),
          },
        },
      ],
    });

    authStore = TestBed.inject(AuthStateStore);
  });

  it('should block unauthenticated users and redirect to /login with returnUrl', () => {
    authStore.clearSession();
    const mockRoute = {} as ActivatedRouteSnapshot;
    const mockState = { url: '/tenants' } as RouterStateSnapshot;

    const result = TestBed.runInInjectionContext(() =>
      platformAuthGuard(mockRoute, mockState),
    );

    expect(result).toEqual({
      commands: ['/login'],
      extras: { queryParams: { returnUrl: '/tenants' } },
    });
  });

  it('should allow access when active session is present', () => {
    authStore.setSession({
      accessToken: 'valid_token',
      expiresAt: Date.now() + 100000,
      user: {
        id: '1',
        email: 'admin@vialiq.local',
        name: 'Admin',
        roles: ['PlatformSuperAdmin'],
      },
    });

    const mockRoute = {} as ActivatedRouteSnapshot;
    const mockState = { url: '/dashboard' } as RouterStateSnapshot;

    const result = TestBed.runInInjectionContext(() =>
      platformAuthGuard(mockRoute, mockState),
    );

    expect(result).toBe(true);
  });
});
