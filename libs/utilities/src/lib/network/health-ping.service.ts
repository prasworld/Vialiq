import { Injectable, computed, inject, signal } from '@angular/core';
import { TranslationService } from '../i18n/angular/translation.service';
import {
  DEFAULT_DEADLINE_MS,
  DEFAULT_RETRIES,
  DEFAULT_RETRY_DELAY_MS,
  EndpointHealthResult,
  HEALTH_HTTP,
  HEALTH_NOTIFIER,
  HEALTH_PING_CONFIG,
  HEALTH_TOAST_ID_PREFIX,
  HealthEndpointConfig,
  UTILITIES_I18N_KEYS,
  UTILITIES_I18N_NAMESPACE,
} from '../models';

export function resolveEndpointUrl(endpoint: HealthEndpointConfig): string {
  if (!endpoint.baseUrl) {
    return endpoint.path;
  }
  const base = endpoint.baseUrl.replace(/\/+$/, '');
  const path = endpoint.path.startsWith('/') ? endpoint.path : `/${endpoint.path}`;
  return `${base}${path}`;
}

@Injectable({ providedIn: 'root' })
export class HealthPingService {
  private readonly config = inject(HEALTH_PING_CONFIG, { optional: true });
  private readonly notifier = inject(HEALTH_NOTIFIER, { optional: true });
  private readonly translationService = inject(TranslationService, { optional: true });

  private readonly _checking = signal(false);
  private readonly _results = signal<Readonly<Record<string, EndpointHealthResult>>>({});
  private inFlightPromise: Promise<void> | null = null;

  /** True while the initial or retry health check is running. */
  readonly checking = this._checking.asReadonly();

  /** Map of endpoint key to latest health probe result. */
  readonly results = this._results.asReadonly();

  /** List of all configured endpoint results that failed on the most recent check. */
  readonly failedEndpoints = computed(() =>
    Object.values(this._results()).filter((result) => !result.healthy),
  );

  /** Critical endpoints that failed on the most recent check. */
  readonly failedCriticalEndpoints = computed(() =>
    this.failedEndpoints().filter((result) => result.critical),
  );

  /** True when at least one critical endpoint failed and the blocking modal should be shown. */
  readonly hasBlockingError = computed(() => this.failedCriticalEndpoints().length > 0);

  /** True when at least one endpoint has been checked and all checked endpoints are healthy. */
  readonly allHealthy = computed(() => {
    const entries = Object.values(this._results());
    return entries.length > 0 && entries.every((result) => result.healthy);
  });

  /**
   * Checks all configured endpoints concurrently.
   * Deduplicates overlapping calls so rapid retries share the active run.
   */
  checkAll(): Promise<void> {
    if (this.inFlightPromise) {
      return this.inFlightPromise;
    }

    const endpoints = this.config?.endpoints ?? [];
    if (endpoints.length === 0) {
      return Promise.resolve();
    }

    this._checking.set(true);

    this.inFlightPromise = this.runChecks(endpoints).finally(() => {
      this._checking.set(false);
      this.inFlightPromise = null;
    });

    return this.inFlightPromise;
  }

  /** Alias for checkAll() used by retry actions. */
  recheck(): Promise<void> {
    return this.checkAll();
  }

  private async runChecks(endpoints: HealthEndpointConfig[]): Promise<void> {
    const deadlineMs = this.config?.deadlineMs ?? DEFAULT_DEADLINE_MS;
    const retries = this.config?.retries ?? DEFAULT_RETRIES;
    const retryDelayMs = this.config?.retryDelayMs ?? DEFAULT_RETRY_DELAY_MS;

    const settled = await Promise.allSettled(
      endpoints.map((endpoint) =>
        this.probeEndpointWithRetry(endpoint, deadlineMs, retries, retryDelayMs),
      ),
    );

    const nextResults: Record<string, EndpointHealthResult> = { ...this._results() };

    settled.forEach((outcome, index) => {
      const endpoint = endpoints[index];
      const result: EndpointHealthResult =
        outcome.status === 'fulfilled'
          ? outcome.value
          : {
              key: endpoint.key,
              label: endpoint.label,
              url: resolveEndpointUrl(endpoint),
              healthy: false,
              critical: endpoint.critical !== false,
              attempts: retries + 1,
              error: String(outcome.reason),
              checkedAt: new Date().toISOString(),
            };

      nextResults[endpoint.key] = result;

      const toastId = `${HEALTH_TOAST_ID_PREFIX}${endpoint.key}`;
      if (result.healthy) {
        this.notifier?.dismiss?.(toastId);
      } else {
        this.notifier?.dismiss?.(toastId);
        this.notifier?.notifyError(
          this.translate(UTILITIES_I18N_KEYS.Health.UnreachableTitle),
          this.translate(UTILITIES_I18N_KEYS.Health.UnreachableMessage, {
            service: endpoint.label,
          }),
          toastId,
        );
      }
    });

    this._results.set(nextResults);
  }

  private async probeEndpointWithRetry(
    endpoint: HealthEndpointConfig,
    deadlineMs: number,
    retries: number,
    retryDelayMs: number,
  ): Promise<EndpointHealthResult> {
    const url = resolveEndpointUrl(endpoint);
    const totalAttempts = retries + 1;
    let lastError: string | undefined;
    let lastStatus: number | undefined;

    for (let attempt = 1; attempt <= totalAttempts; attempt++) {
      const startedAt = this.now();
      const controller = new AbortController();

      try {
        const response = await this.raceWithDeadline(
          fetch(url, {
            method: HEALTH_HTTP.MethodGet,
            cache: HEALTH_HTTP.CacheNoStore,
            headers: endpoint.headers,
            signal: controller.signal,
          }),
          deadlineMs,
          controller,
        );

        lastStatus = response.status;
        const contentType = response.headers?.get?.(HEALTH_HTTP.HeaderContentType) ?? '';
        if (response.ok && !contentType.includes(HEALTH_HTTP.HtmlContentType)) {
          return {
            key: endpoint.key,
            label: endpoint.label,
            url,
            healthy: true,
            critical: endpoint.critical !== false,
            attempts: attempt,
            latencyMs: Math.round(this.now() - startedAt),
            status: response.status,
            checkedAt: new Date().toISOString(),
          };
        }

        lastError = contentType.includes(HEALTH_HTTP.HtmlContentType)
          ? 'Unexpected HTML response from health endpoint'
          : `HTTP ${response.status}`;
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err);
      }

      if (attempt < totalAttempts && retryDelayMs > 0) {
        await this.delay(retryDelayMs * attempt);
      }
    }

    return {
      key: endpoint.key,
      label: endpoint.label,
      url,
      healthy: false,
      critical: endpoint.critical !== false,
      attempts: totalAttempts,
      status: lastStatus,
      error: lastError,
      checkedAt: new Date().toISOString(),
    };
  }

  /**
   * Races the request promise against a fixed deadline timer.
   * Aborts the underlying fetch request if the deadline wins.
   */
  private raceWithDeadline<T>(
    request: Promise<T>,
    deadlineMs: number,
    controller: AbortController,
  ): Promise<T> {
    let timerId: ReturnType<typeof setTimeout> | undefined;

    const deadlinePromise = new Promise<never>((_, reject) => {
      timerId = setTimeout(() => {
        controller.abort();
        reject(new Error(`Ping deadline exceeded (${deadlineMs}ms)`));
      }, deadlineMs);
    });

    return Promise.race([request, deadlinePromise]).finally(() => {
      if (timerId !== undefined) {
        clearTimeout(timerId);
      }
    });
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private now(): number {
    return typeof performance !== 'undefined' ? performance.now() : Date.now();
  }

  private translate(key: string, params?: Record<string, unknown>): string {
    if (this.translationService) {
      return this.translationService.instant(key, params, UTILITIES_I18N_NAMESPACE);
    }
    return key;
  }
}
