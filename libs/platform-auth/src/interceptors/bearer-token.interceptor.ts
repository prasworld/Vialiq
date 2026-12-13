import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthStateStore } from '../services/auth-state.store';

function isSameOriginApiUrl(url: string): boolean {
  if (url.startsWith('/api/')) {
    return true;
  }

  if (typeof window === 'undefined') {
    return false;
  }

  try {
    const parsed = new URL(url, window.location.origin);
    return parsed.origin === window.location.origin && parsed.pathname.startsWith('/api/');
  } catch {
    return false;
  }
}

/**
 * Universal HTTP Interceptor that attaches the Bearer JWT token to same-origin API calls.
 */
export const bearerTokenInterceptor: HttpInterceptorFn = (req, next) => {
  const authStore = inject(AuthStateStore);
  const token = authStore.token();

  if (token && isSameOriginApiUrl(req.url)) {
    const authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
      },
    });
    return next(authReq);
  }

  return next(req);
};
