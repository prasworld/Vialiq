import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  computed,
  inject,
  linkedSignal,
} from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TranslatePipe } from '@vialiq/utilities';
import { AuthService } from '@vialiq/platform-auth';
import { ContextualPanelService, PanelMode, isPanelMode } from '../services/contextual-panel.service';
import { ViewportService } from '../services/viewport.service';

export interface PanelAuditEntry {
  eventType: string;
  timestamp: string;
  hash: string;
  signer: string;
  variant?: 'info' | 'success' | 'warning' | 'error';
}

@Component({
  selector: 'vi-admin-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, TranslatePipe],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './admin-shell.component.html',
  styleUrl: './admin-shell.component.scss',
})
export class AdminShellComponent {
  private readonly authService = inject(AuthService);
  private readonly viewportService = inject(ViewportService);
  readonly contextualPanel = inject(ContextualPanelService);

  readonly currentUser = this.authService.currentUser;

  readonly auditEntries = computed<PanelAuditEntry[]>(() => {
    const raw = this.contextualPanel.currentContext()?.data?.['auditEntries'];
    return Array.isArray(raw) ? (raw as PanelAuditEntry[]) : [];
  });

  /** Whether the current viewport matches iPad/tablet dimensions (<= 1024px) */
  readonly isTablet = this.viewportService.isTablet;

  /**
   * Navigation rail collapsed state.
   * Uses linkedSignal so it defaults to/tracks tablet responsiveness synchronously
   * without effect(), while still allowing explicit user toggles.
   */
  readonly isNavCollapsed = linkedSignal(() => this.isTablet());

  toggleNav(): void {
    this.isNavCollapsed.update((val) => !val);
  }

  handleLogout(): void {
    this.authService.logout('/login');
  }

  /**
   * Handles tab change from <vi-tabs> or <vi-content-switcher>
   */
  onModeChange(event: Event): void {
    const customEvent = event as CustomEvent<{ toTabId?: PanelMode; value?: PanelMode }>;
    const targetMode = customEvent.detail?.toTabId || customEvent.detail?.value;
    if (isPanelMode(targetMode)) {
      this.contextualPanel.setMode(targetMode);
    }
  }
}
