import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NetworkMonitorService } from './network-monitor.service';
import { NETWORK_MONITOR_CONFIG, NETWORK_NOTIFIER, NetworkNotifier } from '../models';

describe('NetworkMonitorService', () => {
  let notifier: NetworkNotifier;

  const setup = () => {
    notifier = {
      show: vi.fn(),
      dismiss: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        {
          provide: NETWORK_MONITOR_CONFIG,
          useValue: {
            slowThresholdMs: 3_000,
            slowConsecutiveCount: 2,
            recoveryConsecutiveCount: 2,
          },
        },
        { provide: NETWORK_NOTIFIER, useValue: notifier },
      ],
    });

    const service = TestBed.inject(NetworkMonitorService);
    service.start();
    return service;
  };

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('transitions to offline and back to online via window events', () => {
    const service = setup();

    window.dispatchEvent(new Event('offline'));
    expect(service.status()).toBe('offline');
    expect(notifier.show).toHaveBeenCalledWith(
      'error',
      'No internet connection. Changes cannot be saved until you are back online.',
      'vialiq-network-status',
    );

    window.dispatchEvent(new Event('online'));
    expect(service.status()).toBe('online');
    expect(notifier.dismiss).toHaveBeenCalledWith('vialiq-network-status');
    expect(notifier.show).toHaveBeenCalledWith(
      'success',
      'Connection restored.',
      'vialiq-network-restored',
    );
  });

  it('transitions to slow after consecutive slow responses and recovers after consecutive fast responses', () => {
    const service = setup();

    service.recordRequestOutcome(3_500, 200);
    expect(service.status()).toBe('online');

    service.recordRequestOutcome(3_200, 200);
    expect(service.status()).toBe('slow');
    expect(notifier.show).toHaveBeenCalledWith(
      'warning',
      'Your network connection appears slow. Requests may take longer than usual.',
      'vialiq-network-status',
    );

    service.recordRequestOutcome(120, 200);
    expect(service.status()).toBe('slow');

    service.recordRequestOutcome(150, 200);
    expect(service.status()).toBe('online');
    expect(notifier.dismiss).toHaveBeenCalledWith('vialiq-network-status');
  });
});
