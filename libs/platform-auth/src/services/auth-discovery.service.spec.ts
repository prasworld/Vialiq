import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { AuthDiscoveryService } from './auth-discovery.service';
import { AuthDiscoveryResponse } from '../models/auth.models';

describe('AuthDiscoveryService', () => {
  let service: AuthDiscoveryService;
  let httpMock: HttpTestingController;

  const mockResponse: AuthDiscoveryResponse = {
    authMode: 'DirectPassword',
    requiresMfa: false,
    normalizedIdentifier: 'admin@vialiq.local',
    tenantSlug: 'vialiq',
    tenantDisplayName: 'Vialiq',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
        AuthDiscoveryService,
      ],
    });

    service = TestBed.inject(AuthDiscoveryService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('normalizes identifiers and caches completed responses', () => {
    let first: AuthDiscoveryResponse | undefined;
    let second: AuthDiscoveryResponse | undefined;

    service.probe('  Admin@Vialiq.Local  ').subscribe((res) => (first = res));

    const req = httpMock.expectOne('/api/v1/auth/discovery');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ identifier: 'admin@vialiq.local' });
    req.flush(mockResponse);

    service.probe('admin@vialiq.local').subscribe((res) => (second = res));

    httpMock.expectNone('/api/v1/auth/discovery');
    expect(first).toEqual(mockResponse);
    expect(second).toEqual(mockResponse);
  });

  it('deduplicates overlapping in-flight probes for the same identifier', () => {
    const results: AuthDiscoveryResponse[] = [];

    service.probe('admin@vialiq.local').subscribe((res) => results.push(res));
    service.probe('  ADMIN@vialiq.local ').subscribe((res) => results.push(res));

    const req = httpMock.expectOne('/api/v1/auth/discovery');
    req.flush(mockResponse);

    expect(results).toEqual([mockResponse, mockResponse]);
  });

  it('does not cache errors and retries cleanly after a failed probe', () => {
    let firstError: unknown;
    let secondResult: AuthDiscoveryResponse | undefined;

    service.probe('admin@vialiq.local').subscribe({
      error: (err) => (firstError = err),
    });

    const firstReq = httpMock.expectOne('/api/v1/auth/discovery');
    firstReq.flush('Server error', { status: 500, statusText: 'Internal Server Error' });

    expect(firstError).toBeTruthy();

    service.probe('admin@vialiq.local').subscribe((res) => (secondResult = res));

    const secondReq = httpMock.expectOne('/api/v1/auth/discovery');
    secondReq.flush(mockResponse);

    expect(secondResult).toEqual(mockResponse);
  });

  it('keeps the shared request alive when one of multiple subscribers unsubscribes', () => {
    let secondResult: AuthDiscoveryResponse | undefined;

    const sub1 = service.probe('admin@vialiq.local').subscribe();
    service.probe('admin@vialiq.local').subscribe((res) => (secondResult = res));

    sub1.unsubscribe();

    const req = httpMock.expectOne('/api/v1/auth/discovery');
    expect(req.cancelled).toBe(false);
    req.flush(mockResponse);

    expect(secondResult).toEqual(mockResponse);
  });

  it('cancels the request and clears in-flight state when the sole subscriber unsubscribes', () => {
    const sub1 = service.probe('admin@vialiq.local').subscribe();
    const firstReq = httpMock.expectOne('/api/v1/auth/discovery');

    sub1.unsubscribe();
    expect(firstReq.cancelled).toBe(true);

    let secondResult: AuthDiscoveryResponse | undefined;
    service.probe('admin@vialiq.local').subscribe((res) => (secondResult = res));

    const secondReq = httpMock.expectOne('/api/v1/auth/discovery');
    secondReq.flush(mockResponse);

    expect(secondResult).toEqual(mockResponse);
  });

  it('re-fetches after cache TTL expires', () => {
    vi.useFakeTimers();
    try {
      let first: AuthDiscoveryResponse | undefined;
      let second: AuthDiscoveryResponse | undefined;

      service.probe('admin@vialiq.local').subscribe((res) => (first = res));
      httpMock.expectOne('/api/v1/auth/discovery').flush(mockResponse);

      // Advance past the 60s TTL
      vi.advanceTimersByTime(60_001);

      const updated: AuthDiscoveryResponse = {
        ...mockResponse,
        authMode: 'FederatedSso',
        idpName: 'Okta',
      };
      service.probe('admin@vialiq.local').subscribe((res) => (second = res));
      httpMock.expectOne('/api/v1/auth/discovery').flush(updated);

      expect(first).toEqual(mockResponse);
      expect(second).toEqual(updated);
    } finally {
      vi.useRealTimers();
    }
  });

  it('supports invalidate() and forceRefresh to bypass cache', () => {
    service.probe('admin@vialiq.local').subscribe();
    httpMock.expectOne('/api/v1/auth/discovery').flush(mockResponse);

    service.invalidate('ADMIN@vialiq.local');
    service.probe('admin@vialiq.local').subscribe();
    httpMock.expectOne('/api/v1/auth/discovery').flush(mockResponse);

    service.probe('admin@vialiq.local', true).subscribe();
    httpMock.expectOne('/api/v1/auth/discovery').flush(mockResponse);

    service.invalidate();
    service.probe('admin@vialiq.local').subscribe();
    httpMock.expectOne('/api/v1/auth/discovery').flush(mockResponse);
  });
});
