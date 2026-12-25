import '@angular/compiler';
import { setupTestBed } from '@analogjs/vitest-angular/setup-testbed';
import { engine } from './lib/i18n/core/translation-engine';
import { UTILITIES_I18N_NAMESPACE } from './lib/models';
import en from '../assets/i18n/utilities/en.json';
import fr from '../assets/i18n/utilities/fr.json';

setupTestBed({ zoneless: true });

engine.register(UTILITIES_I18N_NAMESPACE, 'en', en);
engine.register(UTILITIES_I18N_NAMESPACE, 'fr', fr);
