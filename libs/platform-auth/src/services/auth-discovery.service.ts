import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, timeout } from 'rxjs';
import { tap } from 'rxjs/operators';
import { AuthDiscoveryRequest, AuthDiscoveryResponse } from '../models/auth.models';

@Injectable({
  providedIn: 'root',
})
export class AuthDiscoveryService {
  private readonly http = inject(HttpClient);
  private readonly discoveryCache = new Map<string, AuthDiscoveryResponse>();

  /**
   * Probe the backend discovery endpoint (Option B).
   * Caches results in memory to avoid duplicate probes for the same identifier.
   */
  probe(identifier: string): Observable<AuthDiscoveryResponse> {
    const cleanId = identifier.trim().toLowerCase();

    const cached = this.discoveryCache.get(cleanId);
    if (cached) {
      return of(cached);
    }

    const payload: AuthDiscoveryRequest = { identifier: cleanId };

    return this.http.post<AuthDiscoveryResponse>('/api/v1/auth/discovery', payload).pipe(
      timeout(10_000),
      tap((res) => this.discoveryCache.set(cleanId, res)),
    );
  }
}
