import { Injectable, signal } from '@angular/core';
import { AuthContext } from '../models/auth.models';

@Injectable({
  providedIn: 'root',
})
export class AuthContextService {
  readonly context = signal<AuthContext>(this.resolveInitialContext());

  private resolveInitialContext(): AuthContext {
    if (typeof window === 'undefined') {
      return {
        tenantSlug: null,
        tenantName: null,
        product: 'super-admin',
        isControlPlane: true,
        returnUrl: '/dashboard',
      };
    }

    const hostname = window.location.hostname.toLowerCase();
    const pathname = window.location.pathname.toLowerCase();

    // 1. Super Admin Control Plane: admin.vialiq.localhost or admin.<domain>
    if (hostname.startsWith('admin.')) {
      return {
        tenantSlug: null,
        tenantName: null,
        product: 'super-admin',
        isControlPlane: true,
        returnUrl: '/dashboard',
      };
    }

    // 2. Tenant Admin Console: manage.{tenantSlug}.vialiq.localhost
    const manageMatch = hostname.match(/^manage\.([a-z0-9-]+)\./);
    if (manageMatch) {
      const slug = manageMatch[1];
      return {
        tenantSlug: slug,
        tenantName: this.formatTenantName(slug),
        product: 'tenant-admin',
        isControlPlane: false,
        returnUrl: '/dashboard',
      };
    }

    // 3. Multi-Product Suites: {tenantSlug}.vialiq.localhost/{product}/*
    const tenantSubdomainMatch = hostname.match(/^([a-z0-9-]+)\./);
    if (tenantSubdomainMatch && !['admin', 'auth', 'manage', 'localhost'].includes(tenantSubdomainMatch[1])) {
      const slug = tenantSubdomainMatch[1];
      let product = 'edc';
      if (pathname.includes('/ctms')) product = 'ctms';
      if (pathname.includes('/etmf')) product = 'etmf';

      return {
        tenantSlug: slug,
        tenantName: this.formatTenantName(slug),
        product,
        isControlPlane: false,
        returnUrl: `/${product}/studies`,
      };
    }

    // Default Fallback
    return {
      tenantSlug: null,
      tenantName: null,
      product: 'super-admin',
      isControlPlane: true,
      returnUrl: '/dashboard',
    };
  }

  private formatTenantName(slug: string): string {
    return slug
      .split('-')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }
}
