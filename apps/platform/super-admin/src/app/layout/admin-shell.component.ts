import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  inject,
  linkedSignal,
} from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TranslatePipe } from '@vialiq/utilities';
import { AuthService } from '@vialiq/platform-auth';
import { ContextualPanelService } from '../services/contextual-panel.service';
import { ViewportService } from '../services/viewport.service';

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
    const customEvent = event as CustomEvent<{ toTabId?: 'edit' | 'queries' | 'audit'; value?: 'edit' | 'queries' | 'audit' }>;
    const targetMode = customEvent.detail?.toTabId || customEvent.detail?.value;
    if (targetMode === 'edit' || targetMode === 'queries' || targetMode === 'audit') {
      this.contextualPanel.setMode(targetMode);
    }
  }
}
