import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { TranslationService } from '../i18n/angular/translation.service';
import {
  DEFAULT_RECOVERY_CONSECUTIVE_COUNT,
  DEFAULT_SLOW_CONSECUTIVE_COUNT,
  DEFAULT_SLOW_THRESHOLD_MS,
  NETWORK_EVENTS,
  NETWORK_MESSAGE_ID,
  NETWORK_MESSAGE_VARIANTS,
  NETWORK_MONITOR_CONFIG,
  NETWORK_NOTIFIER,
  NETWORK_RESTORED_MESSAGE_ID,
  NETWORK_STATUS,
  NetworkInformationLike,
  NetworkStatus,
  SLOW_EFFECTIVE_TYPES,
  UTILITIES_I18N_KEYS,
  UTILITIES_I18N_NAMESPACE,
} from '../models';

@Injectable({ providedIn: 'root' })
export class NetworkMonitorService {
  private readonly config = inject(NETWORK_MONITOR_CONFIG, { optional: true });
  private readonly notifier = inject(NETWORK_NOTIFIER, { optional: true });
  private readonly translationService = inject(TranslationService, { optional: true });
  private readonly destroyRef = inject(DestroyRef);

  private readonly _status = signal<NetworkStatus>(this.getInitialStatus());
  readonly status = this._status.asReadonly();

  private started = false;
  private consecutiveSlowCount = 0;
  private consecutiveFastCount = 0;

  private readonly handleOnline = () => {
    this.consecutiveSlowCount = 0;
    this.consecutiveFastCount = 0;
    this.transitionTo(NETWORK_STATUS.Online);
  };

  private readonly handleOffline = () => {
    this.consecutiveSlowCount = 0;
    this.consecutiveFastCount = 0;
    this.transitionTo(NETWORK_STATUS.Offline);
  };

  private readonly handleConnectionChange = () => {
    if (typeof navigator === 'undefined' || !navigator.onLine) {
      this.transitionTo(NETWORK_STATUS.Offline);
      return;
    }

    const effectiveType = this.getConnection()?.effectiveType;
    if (effectiveType && SLOW_EFFECTIVE_TYPES.has(effectiveType)) {
      this.transitionTo(NETWORK_STATUS.Slow);
    } else if (this._status() === NETWORK_STATUS.Slow) {
      this.transitionTo(NETWORK_STATUS.Online);
    }
  };

  /** Begins listening to browser connectivity and connection quality changes. */
  start(): void {
    if (this.started || typeof window === 'undefined') {
      return;
    }
    this.started = true;

    window.addEventListener(NETWORK_EVENTS.Online, this.handleOnline);
    window.addEventListener(NETWORK_EVENTS.Offline, this.handleOffline);

    const connection = this.getConnection();
    connection?.addEventListener?.(NETWORK_EVENTS.Change, this.handleConnectionChange);

    if (!navigator.onLine) {
      void this.notifyTranslated(
        NETWORK_MESSAGE_VARIANTS.Error,
        UTILITIES_I18N_KEYS.Network.Offline,
        NETWORK_MESSAGE_ID,
        NETWORK_STATUS.Offline,
      );
    } else if (connection?.effectiveType && SLOW_EFFECTIVE_TYPES.has(connection.effectiveType)) {
      void this.notifyTranslated(
        NETWORK_MESSAGE_VARIANTS.Warning,
        UTILITIES_I18N_KEYS.Network.Slow,
        NETWORK_MESSAGE_ID,
        NETWORK_STATUS.Slow,
      );
    }

    this.destroyRef.onDestroy(() => this.stop());
  }

  /** Stops listening to browser events. */
  stop(): void {
    if (!this.started || typeof window === 'undefined') {
      return;
    }
    this.started = false;

    window.removeEventListener(NETWORK_EVENTS.Online, this.handleOnline);
    window.removeEventListener(NETWORK_EVENTS.Offline, this.handleOffline);
    this.getConnection()?.removeEventListener?.(NETWORK_EVENTS.Change, this.handleConnectionChange);
  }

  /** Records an HTTP request outcome from the interceptor. */
  recordRequestOutcome(latencyMs: number, httpStatus: number): void {
    if (httpStatus === 0) {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        this.transitionTo(NETWORK_STATUS.Offline);
      }
      return;
    }

    const slowThresholdMs = this.config?.slowThresholdMs ?? DEFAULT_SLOW_THRESHOLD_MS;
    const slowConsecutive =
      this.config?.slowConsecutiveCount ?? DEFAULT_SLOW_CONSECUTIVE_COUNT;
    const recoveryConsecutive =
      this.config?.recoveryConsecutiveCount ?? DEFAULT_RECOVERY_CONSECUTIVE_COUNT;

    if (latencyMs >= slowThresholdMs) {
      this.consecutiveSlowCount += 1;
      this.consecutiveFastCount = 0;

      if (this.consecutiveSlowCount >= slowConsecutive && this._status() === NETWORK_STATUS.Online) {
        this.transitionTo(NETWORK_STATUS.Slow);
      }
    } else {
      this.consecutiveFastCount += 1;
      this.consecutiveSlowCount = 0;

      if (
        this.consecutiveFastCount >= recoveryConsecutive &&
        this._status() !== NETWORK_STATUS.Online
      ) {
        this.transitionTo(NETWORK_STATUS.Online);
      }
    }
  }

  private transitionTo(next: NetworkStatus, forceNotify = false): void {
    const previous = this._status();
    if (previous === next && !forceNotify) {
      return;
    }

    this._status.set(next);

    if (next === NETWORK_STATUS.Offline) {
      this.notifier?.show(
        NETWORK_MESSAGE_VARIANTS.Error,
        this.translate(UTILITIES_I18N_KEYS.Network.Offline),
        NETWORK_MESSAGE_ID,
      );
      return;
    }

    if (next === NETWORK_STATUS.Slow) {
      this.notifier?.show(
        NETWORK_MESSAGE_VARIANTS.Warning,
        this.translate(UTILITIES_I18N_KEYS.Network.Slow),
        NETWORK_MESSAGE_ID,
      );
      return;
    }

    this.notifier?.dismiss?.(NETWORK_MESSAGE_ID);
    if (previous !== NETWORK_STATUS.Online) {
      this.notifier?.show(
        NETWORK_MESSAGE_VARIANTS.Success,
        this.translate(UTILITIES_I18N_KEYS.Network.Online),
        NETWORK_RESTORED_MESSAGE_ID,
      );
    }
  }

  private getInitialStatus(): NetworkStatus {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return NETWORK_STATUS.Offline;
    }
    return NETWORK_STATUS.Online;
  }

  private getConnection(): NetworkInformationLike | undefined {
    if (typeof navigator === 'undefined') {
      return undefined;
    }
    return (navigator as Navigator & { connection?: NetworkInformationLike }).connection;
  }

  private async notifyTranslated(
    variant: (typeof NETWORK_MESSAGE_VARIANTS)[keyof typeof NETWORK_MESSAGE_VARIANTS],
    key: string,
    id: string,
    expectedStatus: NetworkStatus,
  ): Promise<void> {
    this._status.set(expectedStatus);
    const content = this.translationService
      ? await this.translationService.get(key, undefined, UTILITIES_I18N_NAMESPACE)
      : key;

    // Only show if status hasn't changed while waiting for translations
    if (this._status() === expectedStatus) {
      this.notifier?.show(variant, content, id);
    }
  }

  private translate(key: string): string {
    if (this.translationService) {
      return this.translationService.instant(key, undefined, UTILITIES_I18N_NAMESPACE);
    }
    return key;
  }
}
