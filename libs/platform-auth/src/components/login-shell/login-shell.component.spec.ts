import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { of } from 'rxjs';
import { MFE_NAMESPACE } from '@vialiq/utilities';
import { LoginShellComponent } from './login-shell.component';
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
});
