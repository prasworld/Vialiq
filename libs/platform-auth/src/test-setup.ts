import '@angular/compiler';
import '@analogjs/vitest-angular/setup-snapshots';
import { setupTestBed } from '@analogjs/vitest-angular/setup-testbed';
import { engine } from '@vialiq/utilities';
import { AUTH_I18N_NAMESPACE } from './i18n/auth-translations';
import en from '../assets/i18n/platform-auth/en.json';
import fr from '../assets/i18n/platform-auth/fr.json';

setupTestBed();

engine.register(AUTH_I18N_NAMESPACE, 'en', en);
engine.register(AUTH_I18N_NAMESPACE, 'fr', fr);
