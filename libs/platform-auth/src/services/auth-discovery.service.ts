import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, timeout } from 'rxjs';
import { finalize, shareReplay, tap } from 'rxjs/operators';
import { AuthDiscoveryRequest, AuthDiscoveryResponse } from '../models/auth.models';

interface CachedDiscoveryEntry {
  response: AuthDiscoveryResponse;
  expiresAt: number;
}

const DISCOVERY_CACHE_TTL_MS = 60_000;
const DISCOVERY_CACHE_MAX_SIZE = 100;

@Injectable({
  providedIn: 'root',
})
export class AuthDiscoveryService {
  private readonly http = inject(HttpClient);
  private readonly discoveryCache = new Map<string, CachedDiscoveryEntry>();
  private readonly inFlight = new Map<string, Observable<AuthDiscoveryResponse>>();

  /**
   * Probe the backend discovery endpoint (Option B).
   * Caches results in memory with a short TTL and deduplicates in-flight probes per identifier.
   */
  probe(identifier: string, forceRefresh = false): Observable<AuthDiscoveryResponse> {
    const cleanId = identifier.trim().toLowerCase();

    if (!forceRefresh) {
      const cached = this.discoveryCache.get(cleanId);
      if (cached) {
        if (Date.now() < cached.expiresAt) {
          return of(cached.response);
        }
        this.discoveryCache.delete(cleanId);
      }

      const active = this.inFlight.get(cleanId);
      if (active) {
        return active;
      }
    } else {
      this.discoveryCache.delete(cleanId);
    }

    const payload: AuthDiscoveryRequest = { identifier: cleanId };

    const request$ = this.http.post<AuthDiscoveryResponse>('/api/v1/auth/discovery', payload).pipe(
      timeout(10_000),
      tap((res) => {
        const now = Date.now();
        this.pruneExpired(now);
        if (this.discoveryCache.size >= DISCOVERY_CACHE_MAX_SIZE && !this.discoveryCache.has(cleanId)) {
          const oldestKey = this.discoveryCache.keys().next().value;
          if (oldestKey !== undefined) {
            this.discoveryCache.delete(oldestKey);
          }
        }
        this.discoveryCache.set(cleanId, {
          response: res,
          expiresAt: now + DISCOVERY_CACHE_TTL_MS,
        });
      }),
      finalize(() => {
        if (this.inFlight.get(cleanId) === request$) {
          this.inFlight.delete(cleanId);
        }
      }),
      shareReplay({ bufferSize: 1, refCount: true }),
    );

    this.inFlight.set(cleanId, request$);
    return request$;
  }

  /**
   * Invalidates cached discovery policy for a single identifier or the entire cache.
   */
  invalidate(identifier?: string): void {
    if (identifier === undefined) {
      this.discoveryCache.clear();
      return;
    }
    this.discoveryCache.delete(identifier.trim().toLowerCase());
  }

  private pruneExpired(now: number): void {
    for (const [key, entry] of this.discoveryCache) {
      if (now >= entry.expiresAt) {
        this.discoveryCache.delete(key);
      }
    }
  }
}
