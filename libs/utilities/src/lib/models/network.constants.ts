export const UTILITIES_I18N_NAMESPACE = 'utilities';
export const UTILITIES_I18N_BASE_URL = '/assets/i18n/utilities';

export const DEFAULT_DEADLINE_MS = 5_000;
export const DEFAULT_RETRIES = 2;
export const DEFAULT_RETRY_DELAY_MS = 500;

export const DEFAULT_SLOW_THRESHOLD_MS = 3_000;
export const DEFAULT_SLOW_CONSECUTIVE_COUNT = 2;
export const DEFAULT_RECOVERY_CONSECUTIVE_COUNT = 2;

export const NETWORK_MESSAGE_ID = 'vialiq-network-status';
export const NETWORK_RESTORED_MESSAGE_ID = 'vialiq-network-restored';
export const HEALTH_TOAST_ID_PREFIX = 'health-';

export const NETWORK_STATUS = {
  Online: 'online',
  Slow: 'slow',
  Offline: 'offline',
} as const;

export const NETWORK_EVENTS = {
  Online: 'online',
  Offline: 'offline',
  Change: 'change',
} as const;

export const SLOW_EFFECTIVE_TYPES: ReadonlySet<string> = new Set(['2g', 'slow-2g']);

export const NETWORK_MESSAGE_VARIANTS = {
  Error: 'error',
  Warning: 'warning',
  Success: 'success',
} as const;

export const HEALTH_HTTP = {
  MethodGet: 'GET',
  CacheNoStore: 'no-store',
  HeaderContentType: 'content-type',
  HtmlContentType: 'text/html',
} as const;

export const UTILITIES_I18N_KEYS = {
  Health: {
    Checking: 'UTILITIES.HEALTH.CHECKING',
    UnreachableTitle: 'UTILITIES.HEALTH.UNREACHABLE_TITLE',
    UnreachableMessage: 'UTILITIES.HEALTH.UNREACHABLE_MESSAGE',
    BlockingTitle: 'UTILITIES.HEALTH.BLOCKING_TITLE',
    BlockingMessage: 'UTILITIES.HEALTH.BLOCKING_MESSAGE',
    Retry: 'UTILITIES.HEALTH.RETRY',
    Retrying: 'UTILITIES.HEALTH.RETRYING',
  },
  Network: {
    Offline: 'UTILITIES.NETWORK.OFFLINE',
    Slow: 'UTILITIES.NETWORK.SLOW',
    Online: 'UTILITIES.NETWORK.ONLINE',
  },
} as const;
