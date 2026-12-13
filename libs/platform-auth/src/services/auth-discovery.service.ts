import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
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
      tap((res) => this.discoveryCache.set(cleanId, res)),
      catchError(() => {
        // Dev Fallback when backend API is offline during initial UI wireframe development
        const simulated = this.simulateDiscovery(cleanId);
        this.discoveryCache.set(cleanId, simulated);
        return of(simulated);
      }),
    );
  }

  private simulateDiscovery(identifier: string): AuthDiscoveryResponse {
    // 1. Enterprise SSO Simulation (e.g. Novartis, Pfizer, or explicit 'sso')
    if (identifier.includes('novartis') || identifier.includes('sso')) {
      return {
        authMode: 'FederatedSso',
        tenantSlug: 'novartis',
        tenantDisplayName: 'Novartis Pharmaceuticals',
        idpName: 'Novartis Corporate Okta',
        ssoRedirectUrl: 'https://auth.vialiq.localhost/realms/realm_novartis/protocol/openid-connect/auth',
        requiresMfa: false,
        normalizedIdentifier: identifier,
      };
    }

    if (identifier.includes('pfizer')) {
      return {
        authMode: 'FederatedSso',
        tenantSlug: 'pfizer',
        tenantDisplayName: 'Pfizer Global R&D',
        idpName: 'Pfizer Azure AD Entra ID',
        ssoRedirectUrl: 'https://auth.vialiq.localhost/realms/realm_pfizer/protocol/openid-connect/auth',
        requiresMfa: false,
        normalizedIdentifier: identifier,
      };
    }

    // 2. Direct with MFA Simulation
    if (identifier.includes('mfa')) {
      return {
        authMode: 'DirectMfa',
        tenantSlug: null,
        tenantDisplayName: null,
        idpName: null,
        ssoRedirectUrl: null,
        requiresMfa: true,
        normalizedIdentifier: identifier,
      };
    }

    // 3. Direct Native Password (Default for Platform Operators & Super Admin)
    return {
      authMode: 'DirectPassword',
      tenantSlug: null,
      tenantDisplayName: null,
      idpName: null,
      ssoRedirectUrl: null,
      requiresMfa: false,
      normalizedIdentifier: identifier,
    };
  }
}
