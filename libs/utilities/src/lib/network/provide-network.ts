import {
  EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
  provideAppInitializer,
  provideEnvironmentInitializer,
} from '@angular/core';
import { TranslationService } from '../i18n/angular/translation.service';
import { HealthPingService } from './health-ping.service';
import { NetworkMonitorService } from './network-monitor.service';
import {
  HEALTH_NOTIFIER,
  HEALTH_PING_CONFIG,
  HealthNotifier,
  HealthPingConfig,
  NETWORK_MONITOR_CONFIG,
  NETWORK_NOTIFIER,
  NetworkMonitorConfig,
  NetworkNotifier,
  UTILITIES_I18N_BASE_URL,
  UTILITIES_I18N_NAMESPACE,
} from '../models';

/**
 * Registers the `utilities` i18n namespace at environment initialization time so
 * it is included in the app's eager `loadInitial()` before any health or network
 * notifications fire.
 */
function provideUtilitiesTranslations(): EnvironmentProviders {
  return provideEnvironmentInitializer(() => {
    const translationService = inject(TranslationService, { optional: true });
    translationService?.registerNamespace({
      namespace: UTILITIES_I18N_NAMESPACE,
      baseUrl: UTILITIES_I18N_BASE_URL,
    });
  });
}

/**
 * Registers launch health ping checks without blocking Angular bootstrap.
 * Calls checkAll() fire-and-forget so the UI renders immediately with vi-spin.
 */
export function provideHealthPing(
  config: HealthPingConfig,
  notifier?: HealthNotifier,
): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideUtilitiesTranslations(),
    { provide: HEALTH_PING_CONFIG, useValue: config },
    ...(notifier ? [{ provide: HEALTH_NOTIFIER, useValue: notifier }] : []),
    provideAppInitializer(() => {
      const healthPing = inject(HealthPingService);
      void healthPing.checkAll();
    }),
  ]);
}

/**
 * Registers passive network monitoring (online/offline events, Network Information API,
 * and latency telemetry from networkStatusInterceptor).
 */
export function provideNetworkMonitor(
  config?: NetworkMonitorConfig,
  notifier?: NetworkNotifier,
): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideUtilitiesTranslations(),
    ...(config ? [{ provide: NETWORK_MONITOR_CONFIG, useValue: config }] : []),
    ...(notifier ? [{ provide: NETWORK_NOTIFIER, useValue: notifier }] : []),
    provideAppInitializer(() => {
      inject(NetworkMonitorService).start();
    }),
  ]);
}
