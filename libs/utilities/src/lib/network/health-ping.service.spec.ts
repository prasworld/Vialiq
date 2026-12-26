import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HealthPingService, resolveEndpointUrl } from './health-ping.service';
import {
  HEALTH_NOTIFIER,
  HEALTH_PING_CONFIG,
  HealthNotifier,
  HealthPingConfig,
} from '../models';

describe('HealthPingService', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let notifier: HealthNotifier;

  const setup = (config: HealthPingConfig) => {
    notifier = {
      notifyError: vi.fn(),
      dismiss: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        { provide: HEALTH_PING_CONFIG, useValue: config },
        { provide: HEALTH_NOTIFIER, useValue: notifier },
      ],
    });

    return TestBed.inject(HealthPingService);
  };

  beforeEach(() => {
    vi.useFakeTimers();
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    TestBed.resetTestingModule();
  });

  it('resolves relative and cross-origin endpoint URLs', () => {
    expect(resolveEndpointUrl({ key: 'a', label: 'A', path: '/health' })).toBe('/health');
    expect(
      resolveEndpointUrl({
        key: 'b',
        label: 'B',
        baseUrl: 'https://api.example.com/',
        path: 'health',
      }),
    ).toBe('https://api.example.com/health');
  });

  it('marks endpoint healthy on 200 OK and dismisses any previous error toast', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200 });
    const service = setup({
      endpoints: [{ key: 'api', label: 'API', path: '/health', critical: true }],
    });

    await service.checkAll();

    expect(service.checking()).toBe(false);
    expect(service.allHealthy()).toBe(true);
    expect(service.hasBlockingError()).toBe(false);
    expect(notifier.dismiss).toHaveBeenCalledWith('health-api');
    expect(notifier.notifyError).not.toHaveBeenCalled();
  });

  it('retries 2 times (3 total attempts) and succeeds if a later retry responds OK', async () => {
    fetchMock
      .mockRejectedValueOnce(new Error('network error'))
      .mockResolvedValueOnce({ ok: false, status: 503 })
      .mockResolvedValueOnce({ ok: true, status: 200 });

    const service = setup({
      deadlineMs: 5_000,
      retries: 2,
      retryDelayMs: 500,
      endpoints: [{ key: 'api', label: 'API', path: '/health', critical: true }],
    });

    const promise = service.checkAll();
    await vi.runAllTimersAsync();
    await promise;

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(service.results()['api'].healthy).toBe(true);
    expect(service.results()['api'].attempts).toBe(3);
    expect(service.hasBlockingError()).toBe(false);
  });

  it('aborts via race deadline, sets hasBlockingError, and notifies on failure', async () => {
    fetchMock.mockImplementation((_url: string, init?: RequestInit) => {
      return new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('Aborted', 'AbortError'));
        });
      });
    });

    const service = setup({
      deadlineMs: 5_000,
      retries: 2,
      retryDelayMs: 100,
      endpoints: [{ key: 'api', label: 'Super Admin API', path: '/health', critical: true }],
    });

    const promise = service.checkAll();
    await vi.runAllTimersAsync();
    await promise;

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(service.hasBlockingError()).toBe(true);
    expect(service.failedCriticalEndpoints()).toHaveLength(1);
    expect(notifier.dismiss).toHaveBeenCalledWith('health-api');
    expect(notifier.notifyError).toHaveBeenCalledTimes(1);
    expect(notifier.notifyError).toHaveBeenCalledWith(
      'Backend Unreachable',
      'Unable to connect to Super Admin API. Some features may be unavailable.',
      'health-api',
    );
  });

  it('clears blocking error after a successful retry (BAU)', async () => {
    fetchMock
      .mockRejectedValue(new Error('down'))
      .mockRejectedValueOnce(new Error('down'))
      .mockRejectedValueOnce(new Error('down'));

    const service = setup({
      retries: 2,
      retryDelayMs: 10,
      endpoints: [{ key: 'api', label: 'API', path: '/health', critical: true }],
    });

    const firstCheck = service.checkAll();
    await vi.runAllTimersAsync();
    await firstCheck;
    expect(service.hasBlockingError()).toBe(true);

    fetchMock.mockResolvedValue({ ok: true, status: 200 });
    await service.recheck();

    expect(service.hasBlockingError()).toBe(false);
    expect(service.allHealthy()).toBe(true);
    expect(notifier.dismiss).toHaveBeenCalledWith('health-api');
  });

  it('does not block UI when only a non-critical endpoint fails', async () => {
    fetchMock.mockImplementation((url: string) => {
      if (url === '/health') {
        return Promise.resolve({ ok: true, status: 200 });
      }
      return Promise.reject(new Error('unreachable'));
    });

    const service = setup({
      retries: 0,
      endpoints: [
        { key: 'core', label: 'Core', path: '/health', critical: true },
        { key: 'telemetry', label: 'Telemetry', path: '/telemetry/health', critical: false },
      ],
    });

    await service.checkAll();

    expect(service.hasBlockingError()).toBe(false);
    expect(service.failedEndpoints()).toHaveLength(1);
    expect(notifier.notifyError).toHaveBeenCalledTimes(1);
  });

  it('treats 200 OK text/html SPA fallback responses as unhealthy', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'text/html; charset=utf-8' }),
    });

    const service = setup({
      retries: 0,
      endpoints: [{ key: 'api', label: 'API', path: '/health', critical: true }],
    });

    await service.checkAll();

    expect(service.hasBlockingError()).toBe(true);
    expect(service.results()['api'].error).toContain('HTML');
  });
});
