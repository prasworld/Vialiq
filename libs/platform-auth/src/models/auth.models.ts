export type AuthMode = 'DirectPassword' | 'FederatedSso' | 'DirectMfa';

export interface AuthDiscoveryRequest {
  identifier: string;
}

export interface AuthDiscoveryResponse {
  authMode: AuthMode;
  tenantSlug?: string | null;
  tenantDisplayName?: string | null;
  idpName?: string | null;
  ssoRedirectUrl?: string | null;
  requiresMfa?: boolean;
  normalizedIdentifier: string;
}

export interface AuthContext {
  tenantSlug: string | null;
  tenantName: string | null;
  product: 'super-admin' | 'tenant-admin' | 'edc' | 'ctms' | string;
  isControlPlane: boolean;
  returnUrl: string;
}

export interface LoginCredentials {
  identifier: string;
  password?: string;
  totpCode?: string;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  roles: string[];
  tenantSlug?: string | null;
}

export interface AuthSession {
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
  user: AuthUser;
}
