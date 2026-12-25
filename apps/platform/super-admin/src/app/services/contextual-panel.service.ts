import { Injectable, signal, computed } from '@angular/core';

export const PANEL_MODES = {
  Edit: 'edit',
  Queries: 'queries',
  Audit: 'audit',
} as const;

export type PanelMode = (typeof PANEL_MODES)[keyof typeof PANEL_MODES];

const PANEL_MODE_VALUES = new Set<string>(Object.values(PANEL_MODES));

export function isPanelMode(value: unknown): value is PanelMode {
  return typeof value === 'string' && PANEL_MODE_VALUES.has(value);
}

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
  readonly activeMode = computed<PanelMode>(() => this._context()?.mode ?? PANEL_MODES.Edit);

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
