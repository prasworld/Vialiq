import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  DestroyRef,
  inject,
  signal,
  computed,
} from '@angular/core';
import { Subscription } from 'rxjs';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { MFE_NAMESPACE, TranslatePipe } from '@vialiq/utilities';
import '@vialiq/web-components/alert';
import '@vialiq/web-components/button';
import '@vialiq/web-components/icons/vi-icon';
import '@vialiq/web-components/input';
import '@vialiq/web-components/tag';
import { AuthContextService } from '../../services/auth-context.service';
import { AuthDiscoveryService } from '../../services/auth-discovery.service';
import { AuthService } from '../../services/auth.service';
import {
  AUTH_MODES,
  AUTH_PRODUCTS,
  AUTH_ROUTES,
  AuthDiscoveryResponse,
  LOGIN_STEPS,
  LoginStep,
} from '../../models/auth.models';
import { AUTH_I18N_NAMESPACE } from '../../i18n/auth-translations';

export type { LoginStep };

interface CustomInputEvent extends Event {
  detail?: { value?: string };
}

@Component({
  selector: 'vi-auth-login-shell',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  providers: [{ provide: MFE_NAMESPACE, useValue: AUTH_I18N_NAMESPACE }],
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
  private readonly destroyRef = inject(DestroyRef);

  private activeProbeSub: Subscription | null = null;
  private activeLoginSub: Subscription | null = null;
  private probeRequestSeq = 0;

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.cancelActiveProbe();
      this.cancelActiveLogin();
    });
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
      ? 'AUTH.HEADER.TITLE_TENANT'
      : 'AUTH.HEADER.DEFAULT_TITLE',
  );

  /** Translation key for the subtitle pill */
  readonly contextPillKey = computed(() => {
    const p = this.context().product;
    if (p === AUTH_PRODUCTS.SuperAdmin) return 'AUTH.PILL.SUPER_ADMIN';
    if (p === AUTH_PRODUCTS.TenantAdmin) return 'AUTH.PILL.TENANT_ADMIN';
    if (p === AUTH_PRODUCTS.Edc) return 'AUTH.PILL.EDC';
    if (p === AUTH_PRODUCTS.Ctms) return 'AUTH.PILL.CTMS';
    if (p === AUTH_PRODUCTS.Etmf) return 'AUTH.PILL.ETMF';
    return 'AUTH.PILL.DEFAULT';
  });

  // ── Event Handlers ──────────────────────────────────────────────────────────

  onIdentifierInput(event: CustomInputEvent): void {
    const target = event.target as HTMLInputElement | null;
    const value = event?.detail?.value ?? target?.value ?? '';
    this.identifier.set(value);
    this.errorMessageKey.set(null);
    this.cancelActiveProbe();
  }

  onIdentifierChange(event: CustomInputEvent): void {
    const target = event.target as HTMLInputElement | null;
    const value = event?.detail?.value ?? target?.value ?? '';
    this.identifier.set(value);
    this.triggerDiscoveryProbe();
  }

  onIdentifierBlur(): void {
    if (
      this.identifier().trim() &&
      this.currentStep() === LOGIN_STEPS.Identifier
    ) {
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

  private cancelActiveProbe(): void {
    this.probeRequestSeq++;
    this.activeProbeSub?.unsubscribe();
    this.activeProbeSub = null;
    this.isLoading.set(false);
  }

  triggerDiscoveryProbe(): void {
    const rawId = this.identifier().trim();
    if (!rawId) {
      this.errorMessageKey.set('AUTH.ERRORS.ENTER_IDENTIFIER');
      return;
    }

    this.cancelActiveProbe();

    const normalizedId = rawId.toLowerCase();
    const requestSeq = this.probeRequestSeq;
    this.isLoading.set(true);
    this.errorMessageKey.set(null);

    this.activeProbeSub = this.discoveryService.probe(rawId).subscribe({
      next: (res) => {
        if (
          requestSeq !== this.probeRequestSeq ||
          this.identifier().trim().toLowerCase() !== normalizedId
        ) {
          return;
        }
        this.activeProbeSub = null;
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
        if (
          requestSeq !== this.probeRequestSeq ||
          this.identifier().trim().toLowerCase() !== normalizedId
        ) {
          return;
        }
        this.activeProbeSub = null;
        this.isLoading.set(false);
        this.errorMessageKey.set('AUTH.ERRORS.DISCOVERY_FAILED');
        this.currentStep.set(LOGIN_STEPS.Identifier);
      },
    });
  }

  private cancelActiveLogin(): void {
    this.activeLoginSub?.unsubscribe();
    this.activeLoginSub = null;
    this.authService.cancelPendingLogins();
  }

  handleChangeIdentifier(): void {
    this.cancelActiveProbe();
    this.cancelActiveLogin();
    this.currentStep.set(LOGIN_STEPS.Identifier);
    this.discoveryResult.set(null);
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

    this.cancelActiveLogin();
    this.isLoading.set(true);
    this.errorMessageKey.set(null);

    this.activeLoginSub = this.authService
      .loginDirect({
        identifier: this.identifier(),
        password: rawPass,
      })
      .subscribe({
        next: () => {
          this.activeLoginSub = null;
          this.isLoading.set(false);
          const qParamReturn = this.route.snapshot.queryParamMap.get(
            AUTH_ROUTES.ReturnUrlQueryParam,
          );
          const returnUrl =
            qParamReturn ||
            this.context().returnUrl ||
            AUTH_ROUTES.DefaultDashboard;
          this.router.navigateByUrl(returnUrl);
        },
        error: () => {
          this.isLoading.set(false);
          this.errorMessageKey.set('AUTH.ERRORS.INVALID_CREDENTIALS');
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

    this.cancelActiveLogin();
    this.isLoading.set(true);
    this.errorMessageKey.set(null);

    this.activeLoginSub = this.authService
      .loginDirect({
        identifier: this.identifier(),
        password: this.password(),
        totpCode: code,
      })
      .subscribe({
        next: () => {
          this.activeLoginSub = null;
          this.isLoading.set(false);
          const qParamReturn = this.route.snapshot.queryParamMap.get(
            AUTH_ROUTES.ReturnUrlQueryParam,
          );
          const returnUrl =
            qParamReturn ||
            this.context().returnUrl ||
            AUTH_ROUTES.DefaultDashboard;
          this.router.navigateByUrl(returnUrl);
        },
        error: () => {
          this.isLoading.set(false);
          this.errorMessageKey.set('AUTH.ERRORS.INVALID_CREDENTIALS');
        },
      });
  }
}
