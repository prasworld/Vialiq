import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthStateStore } from '../services/auth-state.store';

/**
 * Universal HTTP Interceptor that attaches the Bearer JWT token to outbound API calls.
 */
export const bearerTokenInterceptor: HttpInterceptorFn = (req, next) => {
  const authStore = inject(AuthStateStore);
  const token = authStore.token();

  if (token && req.url.includes('/api/')) {
    const authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
      },
    });
    return next(authReq);
  }

  return next(req);
};
