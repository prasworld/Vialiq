import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { of, Subject, throwError } from 'rxjs';
import { MFE_NAMESPACE } from '@vialiq/utilities';
import { LoginShellComponent } from './login-shell.component';

vi.mock('@vialiq/web-components/alert', () => ({}));
vi.mock('@vialiq/web-components/button', () => ({}));
vi.mock('@vialiq/web-components/icons/vi-icon', () => ({}));
vi.mock('@vialiq/web-components/input', () => ({}));
vi.mock('@vialiq/web-components/tag', () => ({}));
import { AuthDiscoveryService } from '../../services/auth-discovery.service';
import { AuthDiscoveryResponse } from '../../models/auth.models';

describe('LoginShellComponent', () => {
  const mockDiscoveryService = {
    probe: (identifier: string) => {
      if (identifier.includes('novartis')) {
        const ssoRes: AuthDiscoveryResponse = {
          authMode: 'FederatedSso',
          tenantSlug: 'novartis',
          tenantDisplayName: 'Novartis Pharmaceuticals',
          idpName: 'Novartis Corporate Okta',
          ssoRedirectUrl: 'https://auth.vialiq.localhost/sso',
          requiresMfa: false,
          normalizedIdentifier: identifier,
        };
        return of(ssoRes);
      }

      const directRes: AuthDiscoveryResponse = {
        authMode: 'DirectPassword',
        tenantSlug: null,
        tenantDisplayName: null,
        idpName: null,
        ssoRedirectUrl: null,
        requiresMfa: false,
        normalizedIdentifier: identifier,
      };
      return of(directRes);
    },
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoginShellComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideHttpClient(),
        { provide: AuthDiscoveryService, useValue: mockDiscoveryService },
      ],
    }).compileComponents();
  });

  it('should create the login shell component', () => {
    const fixture = TestBed.createComponent(LoginShellComponent);
    const component = fixture.componentInstance;
    expect(component).toBeTruthy();
  });

  it('should start on the IDENTIFIER step', () => {
    const fixture = TestBed.createComponent(LoginShellComponent);
    const component = fixture.componentInstance;
    expect(component.currentStep()).toBe('IDENTIFIER');
  });

  it('should interpolate tenantName in title via translate pipe', () => {
    const fixture = TestBed.createComponent(LoginShellComponent);
    const component = fixture.componentInstance;
    component.context.set({
      tenantSlug: 'novartis',
      tenantName: 'Novartis AG',
      product: 'edc',
      isControlPlane: false,
      returnUrl: '/edc/dashboard',
    });
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.vi-brand-title')?.textContent).toContain(
      'Sign in to Novartis AG',
    );
  });

  it('should transition to PASSWORD step when direct user is discovered', () => {
    const fixture = TestBed.createComponent(LoginShellComponent);
    const component = fixture.componentInstance;
    component.identifier.set('admin@vialiq.local');
    component.triggerDiscoveryProbe();
    expect(component.currentStep()).toBe('PASSWORD');
  });

  it('should transition to SSO step when federated user is discovered', () => {
    const fixture = TestBed.createComponent(LoginShellComponent);
    const component = fixture.componentInstance;
    component.identifier.set('doctor@novartis.com');
    component.triggerDiscoveryProbe();
    expect(component.currentStep()).toBe('SSO');
    expect(component.discoveryResult()?.tenantDisplayName).toContain('Novartis');
  });

  it('should resolve auth translations from platform-auth even when host provides another MFE_NAMESPACE', async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [LoginShellComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideHttpClient(),
        { provide: MFE_NAMESPACE, useValue: 'host-app' },
        { provide: AuthDiscoveryService, useValue: mockDiscoveryService },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(LoginShellComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.vi-brand-title')?.textContent).toContain('Sign in to Vialiq');
    expect(compiled.querySelector('.vi-help-text')?.textContent).not.toContain('AUTH.IDENTIFIER.HELP_TEXT');
  });

  it('should cancel superseded probes and ignore stale responses for earlier identifiers', async () => {
    const firstSubject = new Subject<AuthDiscoveryResponse>();
    const secondSubject = new Subject<AuthDiscoveryResponse>();
    const controlledDiscovery = {
      probe: (identifier: string) =>
        identifier.includes('novartis') ? firstSubject.asObservable() : secondSubject.asObservable(),
    };

    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [LoginShellComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideHttpClient(),
        { provide: AuthDiscoveryService, useValue: controlledDiscovery },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(LoginShellComponent);
    const component = fixture.componentInstance;

    component.identifier.set('doctor@novartis.com');
    component.triggerDiscoveryProbe();

    component.identifier.set('admin@vialiq.local');
    component.triggerDiscoveryProbe();

    const secondRes: AuthDiscoveryResponse = {
      authMode: 'DirectPassword',
      tenantSlug: null,
      tenantDisplayName: null,
      idpName: null,
      ssoRedirectUrl: null,
      requiresMfa: false,
      normalizedIdentifier: 'admin@vialiq.local',
    };
    const firstRes: AuthDiscoveryResponse = {
      authMode: 'FederatedSso',
      tenantSlug: 'novartis',
      tenantDisplayName: 'Novartis Pharmaceuticals',
      idpName: 'Novartis Corporate Okta',
      ssoRedirectUrl: 'https://auth.vialiq.localhost/sso',
      requiresMfa: false,
      normalizedIdentifier: 'doctor@novartis.com',
    };

    secondSubject.next(secondRes);
    secondSubject.complete();

    // Emit the older probe response after the newer probe completed
    firstSubject.next(firstRes);
    firstSubject.complete();

    expect(component.discoveryResult()).toEqual(secondRes);
    expect(component.currentStep()).toBe('PASSWORD');
  });

  it('should reject empty identifiers without calling discovery', () => {
    const discoveryService = TestBed.inject(AuthDiscoveryService);
    const probeSpy = vi.spyOn(discoveryService, 'probe');

    const fixture = TestBed.createComponent(LoginShellComponent);
    const component = fixture.componentInstance;

    component.identifier.set('   ');
    component.triggerDiscoveryProbe();

    expect(probeSpy).not.toHaveBeenCalled();
    expect(component.errorMessageKey()).toBe('AUTH.ERRORS.ENTER_IDENTIFIER');
    expect(component.currentStep()).toBe('IDENTIFIER');
  });

  it('should stay on IDENTIFIER and show DISCOVERY_FAILED when discovery errors', () => {
    const discoveryService = TestBed.inject(AuthDiscoveryService);
    vi.spyOn(discoveryService, 'probe').mockReturnValueOnce(throwError(() => new Error('timeout')));

    const fixture = TestBed.createComponent(LoginShellComponent);
    const component = fixture.componentInstance;

    component.identifier.set('user@vialiq.local');
    component.triggerDiscoveryProbe();

    expect(component.isLoading()).toBe(false);
    expect(component.currentStep()).toBe('IDENTIFIER');
    expect(component.errorMessageKey()).toBe('AUTH.ERRORS.DISCOVERY_FAILED');
  });
});
