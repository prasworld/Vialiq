import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  inject,
  signal,
  computed,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { TranslatePipe } from '@vialiq/utilities';
import { AuthContextService } from '../../services/auth-context.service';
import { AuthDiscoveryService } from '../../services/auth-discovery.service';
import { AuthService } from '../../services/auth.service';
import { AuthDiscoveryResponse } from '../../models/auth.models';
import { registerAuthTranslations } from '../../i18n/auth-translations';

export type LoginStep = 'IDENTIFIER' | 'PASSWORD' | 'SSO' | 'MFA';

interface CustomInputEvent extends Event {
  detail?: { value?: string };
}

@Component({
  selector: 'vi-auth-login-shell',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './login-shell.component.html',
  styleUrl: './login-shell.component.scss',
})
export class LoginShellComponent {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly contextService = inject(AuthContextService);
  private readonly discoveryService = inject(AuthDiscoveryService);
  private readonly authService = inject(AuthService);

  constructor() {
    registerAuthTranslations();
  }

  readonly context = this.contextService.context;
  readonly currentStep = signal<LoginStep>('IDENTIFIER');
  readonly identifier = signal<string>('');
  readonly password = signal<string>('');
  readonly totpCode = signal<string>('');
  readonly isLoading = signal<boolean>(false);
  readonly errorMessageKey = signal<string | null>(null);
  readonly discoveryResult = signal<AuthDiscoveryResponse | null>(null);

  /** Translation key for the card header */
  readonly cardTitleKey = computed(() =>
    this.context().tenantName ? 'AUTH.HEADER.TITLE_TENANT' : 'AUTH.HEADER.DEFAULT_TITLE',
  );

  /** Translation key for the subtitle pill */
  readonly contextPillKey = computed(() => {
    const p = this.context().product;
    if (p === 'super-admin') return 'AUTH.PILL.SUPER_ADMIN';
    if (p === 'tenant-admin') return 'AUTH.PILL.TENANT_ADMIN';
    if (p === 'edc') return 'AUTH.PILL.EDC';
    return 'AUTH.PILL.DEFAULT';
  });

  // ── Event Handlers ──────────────────────────────────────────────────────────

  onIdentifierInput(event: CustomInputEvent): void {
    const target = event.target as HTMLInputElement | null;
    const value = event?.detail?.value ?? target?.value ?? '';
    this.identifier.set(value);
    this.errorMessageKey.set(null);
  }

  onIdentifierChange(event: CustomInputEvent): void {
    const target = event.target as HTMLInputElement | null;
    const value = event?.detail?.value ?? target?.value ?? '';
    this.identifier.set(value);
    this.triggerDiscoveryProbe();
  }

  onIdentifierBlur(): void {
    if (this.identifier().trim() && this.currentStep() === 'IDENTIFIER') {
      this.triggerDiscoveryProbe();
    }
  }

  onIdentifierKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.triggerDiscoveryProbe();
    }
  }

  onPasswordInput(event: CustomInputEvent): void {
    const target = event.target as HTMLInputElement | null;
    const value = event?.detail?.value ?? target?.value ?? '';
    this.password.set(value);
    this.errorMessageKey.set(null);
  }

  onPasswordKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.handlePasswordSubmit();
    }
  }

  onTotpInput(event: CustomInputEvent): void {
    const target = event.target as HTMLInputElement | null;
    const value = event?.detail?.value ?? target?.value ?? '';
    this.totpCode.set(value);
    this.errorMessageKey.set(null);
  }

  onTotpKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.handleMfaSubmit();
    }
  }

  // ── State Transitions ───────────────────────────────────────────────────────

  triggerDiscoveryProbe(): void {
    const rawId = this.identifier().trim();
    if (!rawId) {
      this.errorMessageKey.set('AUTH.ERRORS.ENTER_IDENTIFIER');
      return;
    }

    this.isLoading.set(true);
    this.errorMessageKey.set(null);

    this.discoveryService.probe(rawId).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.discoveryResult.set(res);

        if (res.authMode === 'FederatedSso') {
          this.currentStep.set('SSO');
        } else if (res.authMode === 'DirectMfa' || res.requiresMfa) {
          this.currentStep.set('MFA');
        } else {
          this.currentStep.set('PASSWORD');
        }
      },
      error: () => {
        this.isLoading.set(false);
        // Fallback to password step on error
        this.currentStep.set('PASSWORD');
      },
    });
  }

  handleChangeIdentifier(): void {
    this.currentStep.set('IDENTIFIER');
    this.errorMessageKey.set(null);
    this.password.set('');
    this.totpCode.set('');
  }

  handlePasswordSubmit(): void {
    const rawPass = this.password();
    if (!rawPass.trim()) {
      this.errorMessageKey.set('AUTH.ERRORS.ENTER_PASSWORD');
      return;
    }

    this.isLoading.set(true);
    this.errorMessageKey.set(null);

    this.authService
      .loginDirect({
        identifier: this.identifier(),
        password: rawPass,
      })
      .subscribe({
        next: () => {
          this.isLoading.set(false);
          const qParamReturn = this.route.snapshot.queryParamMap.get('returnUrl');
          const returnUrl = qParamReturn || this.context().returnUrl || '/dashboard';
          this.router.navigateByUrl(returnUrl);
        },
        error: () => {
          this.isLoading.set(false);
          this.errorMessageKey.set('AUTH.ERRORS.ENTER_PASSWORD');
        },
      });
  }

  handleSsoSubmit(): void {
    const res = this.discoveryResult();
    if (res?.ssoRedirectUrl) {
      window.location.href = res.ssoRedirectUrl;
    } else {
      this.errorMessageKey.set('AUTH.ERRORS.DISCOVERY_FAILED');
    }
  }

  handleMfaSubmit(): void {
    const code = this.totpCode().trim();
    if (!code || code.length < 6) {
      this.errorMessageKey.set('AUTH.ERRORS.ENTER_MFA');
      return;
    }

    this.isLoading.set(true);
    this.errorMessageKey.set(null);

    this.authService
      .loginDirect({
        identifier: this.identifier(),
        password: this.password(),
        totpCode: code,
      })
      .subscribe({
        next: () => {
          this.isLoading.set(false);
          const qParamReturn = this.route.snapshot.queryParamMap.get('returnUrl');
          const returnUrl = qParamReturn || this.context().returnUrl || '/dashboard';
          this.router.navigateByUrl(returnUrl);
        },
        error: () => {
          this.isLoading.set(false);
          this.errorMessageKey.set('AUTH.ERRORS.ENTER_MFA');
        },
      });
  }
}
