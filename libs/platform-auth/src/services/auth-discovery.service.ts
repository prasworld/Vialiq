import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, timeout } from 'rxjs';
import { finalize, shareReplay, tap } from 'rxjs/operators';
import { AuthDiscoveryRequest, AuthDiscoveryResponse } from '../models/auth.models';

@Injectable({
  providedIn: 'root',
})
export class AuthDiscoveryService {
  private readonly http = inject(HttpClient);
  private readonly discoveryCache = new Map<string, AuthDiscoveryResponse>();
  private readonly inFlight = new Map<string, Observable<AuthDiscoveryResponse>>();

  /**
   * Probe the backend discovery endpoint (Option B).
   * Caches results in memory and deduplicates in-flight probes per identifier.
   */
  probe(identifier: string): Observable<AuthDiscoveryResponse> {
    const cleanId = identifier.trim().toLowerCase();

    const cached = this.discoveryCache.get(cleanId);
    if (cached) {
      return of(cached);
    }

    const active = this.inFlight.get(cleanId);
    if (active) {
      return active;
    }

    const payload: AuthDiscoveryRequest = { identifier: cleanId };

    const request$ = this.http.post<AuthDiscoveryResponse>('/api/v1/auth/discovery', payload).pipe(
      timeout(10_000),
      tap((res) => this.discoveryCache.set(cleanId, res)),
      finalize(() => this.inFlight.delete(cleanId)),
      shareReplay({ bufferSize: 1, refCount: true }),
    );

    this.inFlight.set(cleanId, request$);
    return request$;
  }
}
