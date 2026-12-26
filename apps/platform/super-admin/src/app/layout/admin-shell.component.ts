import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  computed,
  inject,
  linkedSignal,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { of } from 'rxjs';
import { map } from 'rxjs/operators';
import { TranslatePipe } from '@vialiq/utilities';
import { AuthService } from '@vialiq/platform-auth';
import {
  ContextualPanelService,
  PANEL_MODES,
  PanelMode,
  isPanelMode,
} from '../services/contextual-panel.service';
import { ControlPlaneApiService } from '../services/control-plane-api.service';
import { OperatorsStore } from '../pages/operators/operators.store';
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
  private readonly api = inject(ControlPlaneApiService);
  private readonly operatorsStore = inject(OperatorsStore);
  private readonly viewportService = inject(ViewportService);
  readonly contextualPanel = inject(ContextualPanelService);

  readonly currentUser = this.authService.currentUser;

  private readonly auditResource = rxResource({
    params: () => {
      const ctx = this.contextualPanel.currentContext();
      if (!ctx || ctx.mode !== PANEL_MODES.Audit || !ctx.recordId) {
        return undefined;
      }
      return ctx.recordId;
    },
    stream: ({ params: recordId }) => {
      if (!recordId) {
        return of([] as PanelAuditEntry[]);
      }
      return this.api.getAuditLogs().pipe(
        map((logs) =>
          logs
            .filter((log) => log.targetEntityId === recordId)
            .map((log) => ({
              eventType: log.eventType,
              timestamp: log.timestampUtc,
              hash: log.entryHash,
              signer: log.actorId,
              variant: 'info' as const,
            })),
        ),
      );
    },
  });

  readonly auditEntries = computed<PanelAuditEntry[]>(() => {
    const raw = this.contextualPanel.currentContext()?.data?.['auditEntries'];
    if (Array.isArray(raw)) {
      return raw as PanelAuditEntry[];
    }
    return this.auditResource.value() ?? [];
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
    this.operatorsStore.invalidate();
    this.contextualPanel.close();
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
