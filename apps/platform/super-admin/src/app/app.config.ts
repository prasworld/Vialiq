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
import { provideHttpClient } from '@angular/common/http';
import { provideTranslations } from '@vialiq/utilities';
import { providePlatformAuth } from '@vialiq/platform-auth';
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
    provideHttpClient(),
    providePlatformAuth(),
    provideTranslations({
      namespace: 'super-admin',
      baseUrl: '/assets/i18n/super-admin',
      eager: true,
    }),
  ],
};
