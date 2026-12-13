import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { provideZonelessChangeDetection } from '@angular/core';
import { AuthService } from './auth.service';
import { AuthStateStore } from './auth-state.store';

describe('AuthService', () => {
  let service: AuthService;
  let store: AuthStateStore;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideRouter([{ path: 'login', component: class {} }]),
        AuthStateStore,
        AuthService,
      ],
    });

    service = TestBed.inject(AuthService);
    store = TestBed.inject(AuthStateStore);
    store.clearSession();
  });

  it('should be created and start unauthenticated', () => {
    expect(service).toBeTruthy();
    expect(service.isAuthenticated()).toBe(false);
    expect(service.currentUser()).toBeNull();
  });

  it('should log in direct credentials and set active session in store', async () => {
    const session = await new Promise((resolve) => {
      service
        .loginDirect({ identifier: 'admin@vialiq.local', password: 'password123' })
        .subscribe(resolve);
    });

    expect(session).toBeTruthy();
    expect(service.isAuthenticated()).toBe(true);
    expect(service.currentUser()?.email).toBe('admin@vialiq.local');
    expect(service.token()).toBeTruthy();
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
});
