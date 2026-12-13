export const AUTH_MODES = {
  DirectPassword: 'DirectPassword',
  FederatedSso: 'FederatedSso',
  DirectMfa: 'DirectMfa',
} as const;

export type AuthMode = (typeof AUTH_MODES)[keyof typeof AUTH_MODES];

export const LOGIN_STEPS = {
  Identifier: 'IDENTIFIER',
  Password: 'PASSWORD',
  Sso: 'SSO',
  Mfa: 'MFA',
} as const;

export type LoginStep = (typeof LOGIN_STEPS)[keyof typeof LOGIN_STEPS];

export const AUTH_PRODUCTS = {
  SuperAdmin: 'super-admin',
  TenantAdmin: 'tenant-admin',
  Edc: 'edc',
  Ctms: 'ctms',
} as const;

export const AUTH_ROUTES = {
  DefaultDashboard: '/dashboard',
  ReturnUrlQueryParam: 'returnUrl',
} as const;

export const AUTH_TRANSLATION_KEYS = {
  HeaderTitleTenant: 'AUTH.HEADER.TITLE_TENANT',
  HeaderDefaultTitle: 'AUTH.HEADER.DEFAULT_TITLE',
  PillSuperAdmin: 'AUTH.PILL.SUPER_ADMIN',
  PillTenantAdmin: 'AUTH.PILL.TENANT_ADMIN',
  PillEdc: 'AUTH.PILL.EDC',
  PillDefault: 'AUTH.PILL.DEFAULT',
  ErrorEnterIdentifier: 'AUTH.ERRORS.ENTER_IDENTIFIER',
  ErrorEnterPassword: 'AUTH.ERRORS.ENTER_PASSWORD',
  ErrorDiscoveryFailed: 'AUTH.ERRORS.DISCOVERY_FAILED',
  ErrorEnterMfa: 'AUTH.ERRORS.ENTER_MFA',
} as const;

export interface AuthDiscoveryRequest {
  identifier: string;
}

interface AuthDiscoveryBase {
  tenantSlug?: string | null;
  tenantDisplayName?: string | null;
  idpName?: string | null;
  ssoRedirectUrl?: string | null;
  normalizedIdentifier: string;
}

export type AuthDiscoveryResponse =
  | (AuthDiscoveryBase & { authMode: 'DirectPassword'; requiresMfa?: false })
  | (AuthDiscoveryBase & { authMode: 'DirectMfa'; requiresMfa: true })
  | (AuthDiscoveryBase & { authMode: 'FederatedSso'; requiresMfa?: boolean });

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
