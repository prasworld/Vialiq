import { computed, Injectable, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormControlStatus,
  FormResetEvent,
  PristineChangeEvent,
  ValueChangeEvent,
} from '@angular/forms';
import { isEqual } from 'lodash-es';
import {
  debounceTime,
  distinctUntilChanged,
  filter,
  map,
  merge,
  startWith,
} from 'rxjs';

export interface FormStateOptions<T = unknown> {
  trackChanges?: boolean;
  debounceMs?: number;
  requireDirtyFlag?: boolean;
  equals?: (a: T, b: T) => boolean;
  onReset?: (snapshot: T) => void;
}

@Injectable()
export class FormStateService<T = unknown> {
  private readonly _fg = signal<AbstractControl | null>(null);
  private readonly _trackChanges = signal(true);
  private readonly _isSubmitting = signal(false);
  private readonly _snapshotRev = signal(0);

  private _hasSnapshot = false;
  private _snapshot: T | undefined;
  private _debounceMs = 150;
  private _requireDirtyFlag = true;
  private _equals: (a: T, b: T) => boolean = isEqual;
  private _onReset?: (snapshot: T) => void;

  private readonly _dirtyResource = rxResource({
    params: () => {
      const fg = this._fg();
      if (!fg || !this._trackChanges()) return undefined;
      return { fg, rev: this._snapshotRev() };
    },
    stream: ({ params: { fg } }) => {
      const rawValueChanges$ = fg.events.pipe(
        filter((e) => e instanceof ValueChangeEvent),
      );
      const valueChanges$ =
        this._debounceMs > 0
          ? rawValueChanges$.pipe(debounceTime(this._debounceMs))
          : rawValueChanges$;

      const immediateEvents$ = fg.events.pipe(
        filter(
          (e) =>
            e instanceof PristineChangeEvent || e instanceof FormResetEvent,
        ),
      );

      return merge(valueChanges$, immediateEvents$).pipe(
        map(() => this._computeDirty(fg)),
        startWith(this._computeDirty(fg)),
        distinctUntilChanged(),
      );
    },
    defaultValue: false,
  });

  private readonly _statusResource = rxResource({
    params: () => this._fg() ?? undefined,
    stream: ({ params: fg }) =>
      fg.statusChanges.pipe(startWith(fg.status), distinctUntilChanged()),
    defaultValue: 'INVALID' as FormControlStatus,
  });

  readonly status = computed(() => this._statusResource.value());
  readonly isDirty = computed(() => this._dirtyResource.value());
  readonly isValid = computed(() => this.status() === 'VALID');
  readonly isPending = computed(() => this.status() === 'PENDING');
  readonly isDisabled = computed(() => this.status() === 'DISABLED');
  readonly isSubmitting = this._isSubmitting.asReadonly();

  readonly canSave = computed(() => {
    if (this._isSubmitting() || !this.isValid()) return false;
    return this._trackChanges() ? this.isDirty() : true;
  });

  readonly canReset = computed(
    () => this._trackChanges() && this.isDirty() && !this._isSubmitting(),
  );

  readonly hasUnsavedChanges = computed(
    () => this._trackChanges() && this.isDirty(),
  );

  init(fg: AbstractControl, options: FormStateOptions<T> = {}): void {
    const trackChanges = options.trackChanges ?? true;

    this._debounceMs = options.debounceMs ?? 150;
    this._requireDirtyFlag = options.requireDirtyFlag ?? true;
    this._equals = options.equals ?? isEqual;
    this._onReset = options.onReset;

    this._trackChanges.set(trackChanges);
    this._isSubmitting.set(false);
    this._hasSnapshot = trackChanges;
    this._snapshot = trackChanges
      ? structuredClone(fg.getRawValue() as T)
      : undefined;

    this._fg.set(fg);
    this._snapshotRev.update((v) => v + 1);
  }

  setSubmitting(submitting: boolean): void {
    this._isSubmitting.set(submitting);
  }

  validate(): boolean {
    const fg = this._fg();
    if (!fg) return false;
    fg.markAllAsTouched();
    fg.updateValueAndValidity();
    return fg.valid;
  }

  markAsPristine(): void {
    const fg = this._fg();
    if (!fg) return;

    if (this._trackChanges()) {
      this._snapshot = structuredClone(fg.getRawValue() as T);
      this._hasSnapshot = true;
    }
    fg.markAsPristine();
    this._snapshotRev.update((v) => v + 1);
  }

  resetToSnapshot(): void {
    const fg = this._fg();
    if (!fg || !this._hasSnapshot) return;

    const cloned = structuredClone(this._snapshot as T);
    if (this._onReset) {
      this._onReset(cloned);
    } else {
      fg.reset(cloned);
    }
    fg.markAsPristine();
    fg.markAsUntouched();
    this._snapshotRev.update((v) => v + 1);
  }

  private _computeDirty(fg: AbstractControl): boolean {
    if (!this._hasSnapshot) return false;
    if (this._requireDirtyFlag && !fg.dirty) return false;
    return !this._equals(this._snapshot as T, fg.getRawValue() as T);
  }
}
