import { EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { AuthStateStore } from '../services/auth-state.store';
import { AuthDiscoveryService } from '../services/auth-discovery.service';
import { AuthContextService } from '../services/auth-context.service';
import { registerAuthTranslations } from '../i18n/auth-translations';

export interface PlatformAuthConfig {
  authority?: string;
  clientId?: string;
  inactivityTimeoutMinutes?: number;
}

export function providePlatformAuth(_config?: PlatformAuthConfig): EnvironmentProviders {
  registerAuthTranslations();
  return makeEnvironmentProviders([
    AuthStateStore,
    AuthService,
    AuthDiscoveryService,
    AuthContextService,
  ]);
}
