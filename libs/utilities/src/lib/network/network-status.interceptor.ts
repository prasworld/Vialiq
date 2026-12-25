import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { tap } from 'rxjs';
import { NetworkMonitorService } from './network-monitor.service';

export const networkStatusInterceptor: HttpInterceptorFn = (req, next) => {
  const monitor = inject(NetworkMonitorService);
  const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return next(req).pipe(
    tap({
      next: (event) => {
        if (event instanceof HttpResponse) {
          const elapsed =
            (typeof performance !== 'undefined' ? performance.now() : Date.now()) - startedAt;
          monitor.recordRequestOutcome(elapsed, event.status);
        }
      },
      error: (err: unknown) => {
        if (err instanceof HttpErrorResponse) {
          const elapsed =
            (typeof performance !== 'undefined' ? performance.now() : Date.now()) - startedAt;
          monitor.recordRequestOutcome(elapsed, err.status);
        }
      },
    }),
  );
};
