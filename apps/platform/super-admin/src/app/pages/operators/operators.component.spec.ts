import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { render, type TemplateResult } from 'lit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TranslationService, engine } from '@vialiq/utilities';
import type { ICellRendererParams } from 'ag-grid-community';
import en from '../../../../public/assets/i18n/super-admin/en.json';
import fr from '../../../../public/assets/i18n/super-admin/fr.json';
import {
  ControlPlaneApiService,
  type PlatformOperatorDto,
} from '../../services/control-plane-api.service';
import { OperatorsComponent } from './operators.component';
import type { OperatorRecord } from './operators.store';

function makeOperator(status: string, id: string): PlatformOperatorDto {
  return {
    id,
    email: `${id}@vialiq.com`,
    displayName: `User ${id}`,
    role: 'PLATFORM_ADMIN',
    status,
    isAlpha: false,
    mfaRequired: true,
    mfaEnrolled: true,
    createdAtUtc: '2026-01-15T10:30:00Z',
    updatedAtUtc: '2026-01-15T10:30:00Z',
    activatedAtUtc: null,
    lastLoginAtUtc: null,
  };
}

describe('OperatorsComponent status translations', () => {
  beforeEach(() => {
    engine.register('super-admin', 'en', en);
    engine.register('super-admin', 'fr', fr);
    engine.setLocale('en');

    TestBed.configureTestingModule({
      imports: [OperatorsComponent],
      providers: [
        {
          provide: ControlPlaneApiService,
          useValue: {
            getOperators: vi.fn().mockReturnValue(
              of([
                makeOperator('ACTIVE', '1'),
                makeOperator('PENDING_ACTIVATION', '2'),
                makeOperator('SUSPENDED', '3'),
                makeOperator('CUSTOM_UNKNOWN', '4'),
              ]),
            ),
          },
        },
        {
          provide: TranslationService,
          useValue: {
            translations: () => 0,
            instant: (key: string) => engine.instant(key, undefined, 'super-admin'),
          },
        },
      ],
    });
  });

  const renderStatusText = (component: OperatorsComponent, row: OperatorRecord): string => {
    const statusCol = component.columnDefs().find((col) => col.field === 'status');
    const renderer = statusCol?.cellRenderer as
      | ((params: Partial<ICellRendererParams<OperatorRecord>>) => TemplateResult)
      | undefined;
    if (!renderer) return '';
    const container = document.createElement('div');
    render(renderer({ data: row }), container);
    return container.textContent?.trim() ?? '';
  };

  it('renders localized English status labels for operator enum values', () => {
    const fixture = TestBed.createComponent(OperatorsComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    const rows = component.operators();
    expect(renderStatusText(component, rows[0])).toBe('Active');
    expect(renderStatusText(component, rows[1])).toBe('Pending Activation');
    expect(renderStatusText(component, rows[2])).toBe('Suspended');
    expect(renderStatusText(component, rows[3])).toBe('Unknown');
  });

  it('renders localized French status labels for operator enum values', () => {
    engine.setLocale('fr');

    const fixture = TestBed.createComponent(OperatorsComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    const rows = component.operators();
    expect(renderStatusText(component, rows[0])).toBe('Actif');
    expect(renderStatusText(component, rows[1])).toBe("En attente d'activation");
    expect(renderStatusText(component, rows[2])).toBe('Suspendu');
    expect(renderStatusText(component, rows[3])).toBe('Inconnu');
  });
});
