import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthStateStore } from '../services/auth-state.store';

/**
 * Universal Route Guard that protects applications across the monorepo.
 * Ensures the user has a valid, non-expired session.
 * If not authenticated, redirects to the login route preserving the returnUrl.
 */
export const platformAuthGuard: CanActivateFn = (_route, state) => {
  const authStore = inject(AuthStateStore);
  const router = inject(Router);

  if (authStore.isAuthenticated()) {
    return true;
  }

  return router.createUrlTree(['/login'], {
    queryParams: {
      returnUrl: state.url,
    },
  });
};
