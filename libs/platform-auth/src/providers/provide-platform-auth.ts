import { EnvironmentProviders, InjectionToken, makeEnvironmentProviders } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideTranslations } from '@vialiq/utilities';
import { AuthService } from '../services/auth.service';
import { AuthStateStore } from '../services/auth-state.store';
import { AuthDiscoveryService } from '../services/auth-discovery.service';
import { AuthContextService } from '../services/auth-context.service';
import { bearerTokenInterceptor } from '../interceptors/bearer-token.interceptor';
import { AUTH_I18N_BASE_URL, AUTH_I18N_NAMESPACE } from '../i18n/auth-translations';

export interface PlatformAuthConfig {
  authority?: string;
  clientId?: string;
  inactivityTimeoutMinutes?: number;
}

export const PLATFORM_AUTH_CONFIG = new InjectionToken<PlatformAuthConfig>('PLATFORM_AUTH_CONFIG');

export function providePlatformAuth(config?: PlatformAuthConfig): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: PLATFORM_AUTH_CONFIG, useValue: config ?? {} },
    provideHttpClient(withInterceptors([bearerTokenInterceptor])),
    provideTranslations({
      namespace: AUTH_I18N_NAMESPACE,
      baseUrl: AUTH_I18N_BASE_URL,
      eager: true,
    }),
    AuthStateStore,
    AuthService,
    AuthDiscoveryService,
    AuthContextService,
  ]);
}
