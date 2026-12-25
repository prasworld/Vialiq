import { Injectable, signal, computed } from '@angular/core';

export type PanelMode = 'edit' | 'queries' | 'audit';

export interface PanelContext {
  mode: PanelMode;
  recordId?: string;
  recordType?: string;
  data?: Record<string, unknown>;
  title: string;
  subtitle?: string;
}

@Injectable({
  providedIn: 'root',
})
export class ContextualPanelService {
  private readonly _isOpen = signal<boolean>(false);
  private readonly _context = signal<PanelContext | null>(null);

  /** Whether the contextual sidebar is currently visible */
  readonly isOpen = this._isOpen.asReadonly();

  /** Current context payload */
  readonly currentContext = this._context.asReadonly();

  /** Active mode (edit, queries, or audit) */
  readonly activeMode = computed(() => this._context()?.mode ?? 'edit');

  /** Open the contextual panel with target configuration */
  open(context: PanelContext): void {
    this._context.set(context);
    this._isOpen.set(true);
  }

  /** Close the contextual panel */
  close(): void {
    this._isOpen.set(false);
  }

  /** Switch between Edit, Queries, and Audit tabs within the active panel */
  setMode(mode: PanelMode): void {
    const current = this._context();
    if (current) {
      this._context.set({
        ...current,
        mode,
      });
    }
  }
}
