import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideZonelessChangeDetection, signal, WritableSignal } from '@angular/core';
import { TranslationService } from '@vialiq/utilities';
import { AuthService } from '@vialiq/platform-auth';
import { AdminShellComponent } from './admin-shell.component';
import { ContextualPanelService } from '../services/contextual-panel.service';
import { ViewportService } from '../services/viewport.service';

vi.mock('@vialiq/web-components/input', () => ({}));

const mockDict: Record<string, string> = {
  'SUPER_ADMIN.HEADER.BRAND': 'Vialiq',
  'SUPER_ADMIN.HEADER.TITLE': 'Platform Admin',
  'SUPER_ADMIN.HEADER.TAG': 'Super Admin',
  'SUPER_ADMIN.HEADER.DEV_ENV': 'Dev Environment',
  'SUPER_ADMIN.HEADER.SIGNOUT': 'Sign Out',
  'SUPER_ADMIN.NAV.PRIMARY': 'Primary Navigation',
  'SUPER_ADMIN.NAV.DASHBOARD': 'Dashboard',
  'SUPER_ADMIN.NAV.TENANTS': 'Tenants',
  'SUPER_ADMIN.NAV.PRODUCTS': 'Products',
  'SUPER_ADMIN.NAV.OPERATORS': 'Operators',
  'SUPER_ADMIN.NAV.AUDIT': 'Audit Logs',
};

describe('AdminShellComponent', () => {
  let isTabletMock: WritableSignal<boolean>;

  beforeEach(async () => {
    isTabletMock = signal(false);

    await TestBed.configureTestingModule({
      imports: [AdminShellComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        {
          provide: TranslationService,
          useValue: {
            translations: signal(0),
            locale: signal('en'),
            isLoading: signal(false),
            instant: (key: string) => mockDict[key] ?? key,
          },
        },
        {
          provide: AuthService,
          useValue: {
            currentUser: signal({
              id: '1',
              email: 'admin@vialiq.local',
              name: 'Lead Operator',
              roles: ['PlatformSuperAdmin'],
            }),
            logout: () => {},
          },
        },
        {
          provide: ViewportService,
          useValue: {
            isTablet: isTabletMock.asReadonly(),
            isMobile: signal(false).asReadonly(),
          },
        },
      ],
    }).compileComponents();
  });

  it('should create the admin shell', () => {
    const fixture = TestBed.createComponent(AdminShellComponent);
    const component = fixture.componentInstance;
    expect(component).toBeTruthy();
  });

  it('should render brand name using translation pipe', () => {
    const fixture = TestBed.createComponent(AdminShellComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.sa-logo-text')?.textContent).toContain(
      'Vialiq',
    );
  });

  it('should render the active operator badge', () => {
    const fixture = TestBed.createComponent(AdminShellComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.sa-user-badge')?.textContent).toContain(
      'Lead Operator',
    );
  });

  it('should toggle navigation rail collapsed state', () => {
    const fixture = TestBed.createComponent(AdminShellComponent);
    const component = fixture.componentInstance;
    expect(component.isNavCollapsed()).toBe(false);
    component.toggleNav();
    expect(component.isNavCollapsed()).toBe(true);
    component.toggleNav();
    expect(component.isNavCollapsed()).toBe(false);
  });

  it('should auto-collapse nav rail when isTablet is true', () => {
    isTabletMock.set(true);
    const fixture = TestBed.createComponent(AdminShellComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    expect(component.isNavCollapsed()).toBe(true);
  });

  it('should open and close the contextual panel via service', () => {
    TestBed.createComponent(AdminShellComponent);
    const service = TestBed.inject(ContextualPanelService);
    expect(service.isOpen()).toBe(false);

    service.open({
      mode: 'edit',
      title: 'Edit Test Record',
      subtitle: 'test-slug',
    });
    expect(service.isOpen()).toBe(true);
    expect(service.activeMode()).toBe('edit');

    service.setMode('audit');
    expect(service.activeMode()).toBe('audit');

    service.close();
    expect(service.isOpen()).toBe(false);
  });
});
