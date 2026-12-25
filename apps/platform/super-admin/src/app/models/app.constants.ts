import { HealthEndpointConfig } from '@vialiq/utilities';

export const SUPER_ADMIN_APP_TITLE = 'Vialiq Super Admin';

export const SUPER_ADMIN_HEALTH_ENDPOINTS: HealthEndpointConfig[] = [
  {
    key: 'super-admin-api',
    path: '/health',
    label: 'Super Admin API',
    critical: true,
  },
];

export const TOAST_VARIANTS = {
  Danger: 'danger',
} as const;

export const SUPER_ADMIN_I18N_NAMESPACE = 'super-admin';
export const SUPER_ADMIN_I18N_BASE_URL = '/assets/i18n/super-admin';
