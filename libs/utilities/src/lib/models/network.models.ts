import { InjectionToken } from '@angular/core';
import { NETWORK_MESSAGE_VARIANTS, NETWORK_STATUS } from './network.constants';

export interface HealthEndpointConfig {
  /** Unique identifier used for result tracking and toast deduplication. */
  key: string;
  /** Human-readable service label (fallback if labelKey is not set). */
  label: string;
  /** Optional base URL / host override per environment or deployment. */
  baseUrl?: string;
  /** Path to probe (e.g. '/health'). */
  path: string;
  /** Whether a failure blocks the UI with the retry modal. Defaults to true. */
  critical?: boolean;
  /** Optional headers to send with the health probe. */
  headers?: Record<string, string>;
}

export interface HealthPingConfig {
  /** Endpoints to probe on launch and on retry. */
  endpoints: HealthEndpointConfig[];
  /** Per-attempt race deadline in milliseconds. Defaults to 5000. */
  deadlineMs?: number;
  /** Number of retries after the initial attempt fails. Defaults to 2 (3 total attempts). */
  retries?: number;
  /** Base delay between retries in milliseconds. Defaults to 500. */
  retryDelayMs?: number;
}

export interface EndpointHealthResult {
  key: string;
  label: string;
  url: string;
  healthy: boolean;
  critical: boolean;
  attempts: number;
  latencyMs?: number;
  status?: number;
  error?: string;
  checkedAt: string;
}

export interface HealthNotifier {
  notifyError: (title: string, message: string, key: string) => void;
  dismiss?: (key: string) => void;
}

export type NetworkStatus = (typeof NETWORK_STATUS)[keyof typeof NETWORK_STATUS];
export type NetworkMessageVariant =
  (typeof NETWORK_MESSAGE_VARIANTS)[keyof typeof NETWORK_MESSAGE_VARIANTS];

export interface NetworkMonitorConfig {
  /** Latency threshold in ms above which a request counts as slow. Defaults to 3000. */
  slowThresholdMs?: number;
  /** Consecutive slow requests required before transitioning to 'slow'. Defaults to 2. */
  slowConsecutiveCount?: number;
  /** Consecutive fast requests required before recovering from 'slow' to 'online'. Defaults to 2. */
  recoveryConsecutiveCount?: number;
}

export interface NetworkNotifier {
  show: (variant: NetworkMessageVariant, content: string, id: string) => void;
  dismiss?: (id: string) => void;
}

export interface NetworkInformationLike {
  effectiveType?: string;
  addEventListener?: (type: 'change', listener: () => void) => void;
  removeEventListener?: (type: 'change', listener: () => void) => void;
}

export const HEALTH_PING_CONFIG = new InjectionToken<HealthPingConfig>('HEALTH_PING_CONFIG');
export const HEALTH_NOTIFIER = new InjectionToken<HealthNotifier>('HEALTH_NOTIFIER');
export const NETWORK_MONITOR_CONFIG = new InjectionToken<NetworkMonitorConfig>(
  'NETWORK_MONITOR_CONFIG',
);
export const NETWORK_NOTIFIER = new InjectionToken<NetworkNotifier>('NETWORK_NOTIFIER');
