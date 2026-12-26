import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ControlPlaneApiService,
  type PlatformOperatorDto,
} from '../../services/control-plane-api.service';
import { OperatorsStore } from './operators.store';

const MOCK_OPERATOR: PlatformOperatorDto = {
  id: 'op-1',
  email: 'admin@vialiq.com',
  displayName: 'Alpha Admin',
  role: 'PLATFORM_ADMIN',
  status: 'ACTIVE',
  isAlpha: true,
  mfaRequired: true,
  mfaEnrolled: true,
  createdAtUtc: '2026-01-15T10:30:00Z',
  updatedAtUtc: '2026-01-15T10:30:00Z',
  activatedAtUtc: '2026-01-15T10:30:00Z',
  lastLoginAtUtc: '2026-01-20T08:15:00Z',
};

describe('OperatorsStore', () => {
  let getOperatorsMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    getOperatorsMock = vi.fn().mockReturnValue(of([MOCK_OPERATOR]));

    TestBed.configureTestingModule({
      providers: [
        {
          provide: ControlPlaneApiService,
          useValue: { getOperators: getOperatorsMock },
        },
      ],
    });
  });

  it('loads operators and maps them into OperatorRecord view models', () => {
    const store = TestBed.inject(OperatorsStore);

    store.load();

    expect(getOperatorsMock).toHaveBeenCalledTimes(1);
    expect(store.loading()).toBe(false);
    expect(store.error()).toBeNull();
    expect(store.hasCache()).toBe(true);
    expect(store.operatorCount()).toBe(1);
    expect(store.operators()[0]).toMatchObject({
      id: 'op-1',
      initial: 'A',
      authMethod: 'OIDC + MFA Enrolled',
      statusVariant: 'success',
    });
  });

  it('skips redundant network calls while cache is fresh unless forced', () => {
    const store = TestBed.inject(OperatorsStore);

    store.load();
    store.load();
    expect(getOperatorsMock).toHaveBeenCalledTimes(1);

    store.load({ force: true });
    expect(getOperatorsMock).toHaveBeenCalledTimes(2);
  });

  it('records error state when API call fails', () => {
    getOperatorsMock.mockReturnValueOnce(throwError(() => new Error('API down')));
    const store = TestBed.inject(OperatorsStore);

    store.load();

    expect(store.loading()).toBe(false);
    expect(store.error()).toBe('API down');
    expect(store.hasCache()).toBe(false);
  });

  it('clears state on invalidate()', () => {
    const store = TestBed.inject(OperatorsStore);

    store.load();
    expect(store.operatorCount()).toBe(1);

    store.invalidate();
    expect(store.operatorCount()).toBe(0);
    expect(store.hasCache()).toBe(false);
    expect(store.error()).toBeNull();
  });
});
