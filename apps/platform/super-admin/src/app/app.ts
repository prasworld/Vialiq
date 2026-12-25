import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import {
  HealthPingService,
  TranslationService,
  UTILITIES_I18N_KEYS,
  UTILITIES_I18N_NAMESPACE,
} from '@vialiq/utilities';
import { SUPER_ADMIN_APP_TITLE } from './models';

@Component({
  selector: 'vi-root',
  standalone: true,
  imports: [RouterOutlet],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly title = SUPER_ADMIN_APP_TITLE;
  protected readonly healthPing = inject(HealthPingService);
  private readonly translationService = inject(TranslationService);

  protected readonly isChecking = this.healthPing.checking;
  protected readonly showBlockingModal = computed(
    () => !this.healthPing.checking() && this.healthPing.hasBlockingError(),
  );

  protected readonly checkingTip = computed(() => {
    this.translationService.translations();
    return this.translationService.instant(
      UTILITIES_I18N_KEYS.Health.Checking,
      undefined,
      UTILITIES_I18N_NAMESPACE,
    );
  });

  protected readonly blockingTitle = computed(() => {
    this.translationService.translations();
    return this.translationService.instant(
      UTILITIES_I18N_KEYS.Health.BlockingTitle,
      undefined,
      UTILITIES_I18N_NAMESPACE,
    );
  });

  protected readonly blockingMessage = computed(() => {
    this.translationService.translations();
    const services = this.healthPing
      .failedCriticalEndpoints()
      .map((endpoint) => endpoint.label)
      .join(', ');
    return this.translationService.instant(
      UTILITIES_I18N_KEYS.Health.BlockingMessage,
      { services },
      UTILITIES_I18N_NAMESPACE,
    );
  });

  protected readonly retryLabel = computed(() => {
    this.translationService.translations();
    return this.translationService.instant(
      this.healthPing.checking()
        ? UTILITIES_I18N_KEYS.Health.Retrying
        : UTILITIES_I18N_KEYS.Health.Retry,
      undefined,
      UTILITIES_I18N_NAMESPACE,
    );
  });

  protected retryHealthCheck(): void {
    void this.healthPing.recheck();
  }
}
