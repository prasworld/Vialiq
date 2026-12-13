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
import {
  AUTH_MODES,
  AUTH_PRODUCTS,
  AUTH_ROUTES,
  AUTH_TRANSLATION_KEYS,
  AuthDiscoveryResponse,
  LOGIN_STEPS,
  LoginStep,
} from '../../models/auth.models';
import { registerAuthTranslations } from '../../i18n/auth-translations';

export type { LoginStep };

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
  readonly currentStep = signal<LoginStep>(LOGIN_STEPS.Identifier);
  readonly identifier = signal<string>('');
  readonly password = signal<string>('');
  readonly totpCode = signal<string>('');
  readonly isLoading = signal<boolean>(false);
  readonly errorMessageKey = signal<string | null>(null);
  readonly discoveryResult = signal<AuthDiscoveryResponse | null>(null);

  /** Translation key for the card header */
  readonly cardTitleKey = computed(() =>
    this.context().tenantName
      ? AUTH_TRANSLATION_KEYS.HeaderTitleTenant
      : AUTH_TRANSLATION_KEYS.HeaderDefaultTitle,
  );

  /** Translation key for the subtitle pill */
  readonly contextPillKey = computed(() => {
    const p = this.context().product;
    if (p === AUTH_PRODUCTS.SuperAdmin) return AUTH_TRANSLATION_KEYS.PillSuperAdmin;
    if (p === AUTH_PRODUCTS.TenantAdmin) return AUTH_TRANSLATION_KEYS.PillTenantAdmin;
    if (p === AUTH_PRODUCTS.Edc) return AUTH_TRANSLATION_KEYS.PillEdc;
    return AUTH_TRANSLATION_KEYS.PillDefault;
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
    if (this.identifier().trim() && this.currentStep() === LOGIN_STEPS.Identifier) {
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
      this.errorMessageKey.set(AUTH_TRANSLATION_KEYS.ErrorEnterIdentifier);
      return;
    }

    this.isLoading.set(true);
    this.errorMessageKey.set(null);

    this.discoveryService.probe(rawId).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.discoveryResult.set(res);

        if (res.authMode === AUTH_MODES.FederatedSso) {
          this.currentStep.set(LOGIN_STEPS.Sso);
        } else if (res.authMode === AUTH_MODES.DirectMfa || res.requiresMfa) {
          this.currentStep.set(LOGIN_STEPS.Mfa);
        } else {
          this.currentStep.set(LOGIN_STEPS.Password);
        }
      },
      error: () => {
        this.isLoading.set(false);
        // Fallback to password step on error
        this.currentStep.set(LOGIN_STEPS.Password);
      },
    });
  }

  handleChangeIdentifier(): void {
    this.currentStep.set(LOGIN_STEPS.Identifier);
    this.errorMessageKey.set(null);
    this.password.set('');
    this.totpCode.set('');
  }

  handlePasswordSubmit(): void {
    const rawPass = this.password();
    if (!rawPass.trim()) {
      this.errorMessageKey.set(AUTH_TRANSLATION_KEYS.ErrorEnterPassword);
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
          const qParamReturn = this.route.snapshot.queryParamMap.get(AUTH_ROUTES.ReturnUrlQueryParam);
          const returnUrl = qParamReturn || this.context().returnUrl || AUTH_ROUTES.DefaultDashboard;
          this.router.navigateByUrl(returnUrl);
        },
        error: () => {
          this.isLoading.set(false);
          this.errorMessageKey.set(AUTH_TRANSLATION_KEYS.ErrorEnterPassword);
        },
      });
  }

  handleSsoSubmit(): void {
    const res = this.discoveryResult();
    if (res?.ssoRedirectUrl) {
      window.location.href = res.ssoRedirectUrl;
    } else {
      this.errorMessageKey.set(AUTH_TRANSLATION_KEYS.ErrorDiscoveryFailed);
    }
  }

  handleMfaSubmit(): void {
    const code = this.totpCode().trim();
    if (!code || code.length < 6) {
      this.errorMessageKey.set(AUTH_TRANSLATION_KEYS.ErrorEnterMfa);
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
          const qParamReturn = this.route.snapshot.queryParamMap.get(AUTH_ROUTES.ReturnUrlQueryParam);
          const returnUrl = qParamReturn || this.context().returnUrl || AUTH_ROUTES.DefaultDashboard;
          this.router.navigateByUrl(returnUrl);
        },
        error: () => {
          this.isLoading.set(false);
          this.errorMessageKey.set(AUTH_TRANSLATION_KEYS.ErrorEnterMfa);
        },
      });
  }
}
