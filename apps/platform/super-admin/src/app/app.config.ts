import {
  ApplicationConfig,
  ApplicationRef,
  EnvironmentInjector,
  createComponent,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  DEFAULT_DEADLINE_MS,
  DEFAULT_RETRIES,
  NETWORK_MESSAGE_VARIANTS,
  NetworkMessageVariant,
  networkStatusInterceptor,
  provideHealthPing,
  provideNetworkMonitor,
  provideTranslations,
} from '@vialiq/utilities';
import {
  SUPER_ADMIN_HEALTH_ENDPOINTS,
  SUPER_ADMIN_I18N_BASE_URL,
  SUPER_ADMIN_I18N_NAMESPACE,
  TOAST_VARIANTS,
} from './models';
import { providePlatformAuth } from '@vialiq/platform-auth';
import { ViToastService } from '@vialiq/web-components/toast';
import { ViMessageService } from '@vialiq/web-components/message';
import { container } from 'tsyringe';
import { registerViGridAdapter } from '@vialiq/web-components/data-grid';
import { createAngularGridAdapter } from '@vialiq/web-components/data-grid/angular';
import { appRoutes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideAppInitializer(() => {
      registerViGridAdapter(
        createAngularGridAdapter({
          createComponent,
          appRef: inject(ApplicationRef),
          envInjector: inject(EnvironmentInjector),
        }),
      );
    }),
    provideRouter(appRoutes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([networkStatusInterceptor])),
    provideHealthPing(
      {
        deadlineMs: DEFAULT_DEADLINE_MS,
        retries: DEFAULT_RETRIES,
        endpoints: SUPER_ADMIN_HEALTH_ENDPOINTS,
      },
      (() => {
        const toastService = container.resolve(ViToastService);
        return {
          notifyError: (title: string, message: string, id: string) =>
            toastService.show({
              id,
              variant: TOAST_VARIANTS.Danger,
              title,
              message,
              duration: 8_000,
              closable: true,
            }),
          dismiss: (id: string) => toastService.dismiss(id),
        };
      })(),
    ),
    provideNetworkMonitor(
      undefined,
      (() => {
        const messageService = container.resolve(ViMessageService);
        return {
          show: (variant: NetworkMessageVariant, content: string, id: string) =>
            messageService.show({
              id,
              variant,
              content,
              duration: variant === NETWORK_MESSAGE_VARIANTS.Error ? 0 : 4_000,
            }),
          dismiss: (id: string) => messageService.dismiss(id),
        };
      })(),
    ),
    providePlatformAuth(),
    provideTranslations({
      namespace: SUPER_ADMIN_I18N_NAMESPACE,
      baseUrl: SUPER_ADMIN_I18N_BASE_URL,
      eager: true,
    }),
  ],
};
