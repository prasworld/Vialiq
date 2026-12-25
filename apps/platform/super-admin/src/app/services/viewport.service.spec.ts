import { TestBed } from '@angular/core/testing';
import { PLATFORM_ID } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { ViewportService } from './viewport.service';

describe('ViewportService', () => {
  it('should initialize with false when running in non-browser platform (SSR safe)', () => {
    TestBed.configureTestingModule({
      providers: [
        ViewportService,
        { provide: PLATFORM_ID, useValue: 'server' },
      ],
    });

    const service = TestBed.inject(ViewportService);
    expect(service.isTablet()).toBe(false);
    expect(service.isMobile()).toBe(false);
  });

  it('should detect tablet viewport when matchMedia returns true', () => {
    const mockMatchMedia = (query: string): MediaQueryList => ({
      matches: query.includes('1024px'),
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => true,
    });

    const mockDocument = {
      defaultView: {
        matchMedia: mockMatchMedia,
      },
    };

    TestBed.configureTestingModule({
      providers: [
        ViewportService,
        { provide: PLATFORM_ID, useValue: 'browser' },
        { provide: DOCUMENT, useValue: mockDocument },
      ],
    });

    const service = TestBed.inject(ViewportService);
    expect(service.isTablet()).toBe(true);
    expect(service.isMobile()).toBe(false);
  });
});
