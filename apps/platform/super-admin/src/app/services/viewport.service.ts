import {
  Injectable,
  inject,
  signal,
  PLATFORM_ID,
  DestroyRef,
} from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';

export interface ViewportBreakpoints {
  tablet: string;
  mobile: string;
}

const DEFAULT_BREAKPOINTS: ViewportBreakpoints = {
  tablet: '(max-width: 1024px)',
  mobile: '(max-width: 768px)',
};

/**
 * Angular-native Viewport and Breakpoint detection service.
 * Injects DOCUMENT and PLATFORM_ID to remain 100% SSR-safe and test-friendly.
 */
@Injectable({
  providedIn: 'root',
})
export class ViewportService {
  private readonly document = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  private readonly _isTablet = signal<boolean>(false);
  private readonly _isMobile = signal<boolean>(false);

  /** Whether the current viewport matches tablet dimensions (<= 1024px) */
  readonly isTablet = this._isTablet.asReadonly();

  /** Whether the current viewport matches mobile dimensions (<= 768px) */
  readonly isMobile = this._isMobile.asReadonly();

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      const windowRef = this.document.defaultView;
      if (windowRef && typeof windowRef.matchMedia === 'function') {
        this.setupMediaQueries(windowRef);
      }
    }
  }

  private setupMediaQueries(windowRef: Window): void {
    const tabletMql = windowRef.matchMedia(DEFAULT_BREAKPOINTS.tablet);
    const mobileMql = windowRef.matchMedia(DEFAULT_BREAKPOINTS.mobile);

    this._isTablet.set(tabletMql.matches);
    this._isMobile.set(mobileMql.matches);

    const onTabletChange = (e: MediaQueryListEvent) => {
      this._isTablet.set(e.matches);
    };

    const onMobileChange = (e: MediaQueryListEvent) => {
      this._isMobile.set(e.matches);
    };

    tabletMql.addEventListener('change', onTabletChange);
    mobileMql.addEventListener('change', onMobileChange);

    this.destroyRef.onDestroy(() => {
      tabletMql.removeEventListener('change', onTabletChange);
      mobileMql.removeEventListener('change', onMobileChange);
    });
  }
}
