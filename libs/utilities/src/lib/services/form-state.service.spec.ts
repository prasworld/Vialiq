import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { FormStateService } from './form-state.service';

interface TestModel {
  name: string;
  email: string;
}

describe('FormStateService', () => {
  let service: FormStateService<TestModel>;
  let form: FormGroup<{
    name: FormControl<string>;
    email: FormControl<string>;
  }>;

  async function flushResources(): Promise<void> {
    TestBed.flushEffects();
    await Promise.resolve();
    TestBed.flushEffects();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [FormStateService],
    });
    service = TestBed.inject(FormStateService);

    form = new FormGroup({
      name: new FormControl('Initial Name', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      email: new FormControl('initial@test.com', {
        nonNullable: true,
        validators: [Validators.required, Validators.email],
      }),
    });
  });

  it('should initialize with default states', () => {
    expect(service.isDirty()).toBe(false);
    expect(service.status()).toBe('INVALID');
    expect(service.isSubmitting()).toBe(false);
    expect(service.canSave()).toBe(false);
  });

  it('should reflect form validity on init', async () => {
    service.init(form, { debounceMs: 0 });
    await flushResources();

    expect(service.status()).toBe('VALID');
    expect(service.isValid()).toBe(true);
    expect(service.isDirty()).toBe(false);
    expect(service.canSave()).toBe(false); // Valid but not dirty
  });

  it('should detect dirty state when value changes and control is marked dirty', async () => {
    service.init(form, { debounceMs: 0, requireDirtyFlag: true });
    await flushResources();

    form.controls.name.setValue('Modified Name');
    form.controls.name.markAsDirty();
    await flushResources();

    expect(service.isDirty()).toBe(true);
    expect(service.canSave()).toBe(true);
    expect(service.hasUnsavedChanges()).toBe(true);
    expect(service.canReset()).toBe(true);
  });

  it('should not consider form dirty if value changes back to snapshot', async () => {
    service.init(form, { debounceMs: 0, requireDirtyFlag: true });
    await flushResources();

    form.controls.name.setValue('Modified Name');
    form.controls.name.markAsDirty();
    await flushResources();
    expect(service.isDirty()).toBe(true);

    form.controls.name.setValue('Initial Name');
    await flushResources();
    expect(service.isDirty()).toBe(false);
  });

  it('should ignore value changes when trackChanges is false', async () => {
    service.init(form, { trackChanges: false });
    await flushResources();

    form.controls.name.setValue('Modified Name');
    form.controls.name.markAsDirty();
    await flushResources();

    expect(service.isDirty()).toBe(false);
    expect(service.canSave()).toBe(true); // Can save directly when not tracking changes
  });

  it('should update submitting flag and prevent saving while submitting', async () => {
    service.init(form, { debounceMs: 0 });
    await flushResources();

    form.controls.name.setValue('Modified Name');
    form.controls.name.markAsDirty();
    await flushResources();

    expect(service.canSave()).toBe(true);

    service.setSubmitting(true);
    expect(service.isSubmitting()).toBe(true);
    expect(service.canSave()).toBe(false);
    expect(service.canReset()).toBe(false);

    service.setSubmitting(false);
    expect(service.canSave()).toBe(true);
  });

  it('should reset to snapshot properly', async () => {
    service.init(form, { debounceMs: 0 });
    await flushResources();

    form.controls.name.setValue('Changed Name');
    form.controls.name.markAsDirty();
    await flushResources();
    expect(service.isDirty()).toBe(true);

    service.resetToSnapshot();
    await flushResources();

    expect(form.controls.name.value).toBe('Initial Name');
    expect(form.dirty).toBe(false);
    expect(service.isDirty()).toBe(false);
  });

  it('should support custom onReset handler', async () => {
    const onResetSpy = vi.fn();
    service.init(form, { debounceMs: 0, onReset: onResetSpy });
    await flushResources();

    form.controls.name.setValue('Changed Name');
    form.controls.name.markAsDirty();
    await flushResources();

    service.resetToSnapshot();
    await flushResources();

    expect(onResetSpy).toHaveBeenCalledWith({
      name: 'Initial Name',
      email: 'initial@test.com',
    });
  });

  it('should update snapshot when markAsPristine is called', async () => {
    service.init(form, { debounceMs: 0 });
    await flushResources();

    form.controls.name.setValue('New Baseline');
    form.controls.name.markAsDirty();
    await flushResources();
    expect(service.isDirty()).toBe(true);

    service.markAsPristine();
    await flushResources();

    expect(form.dirty).toBe(false);
    expect(service.isDirty()).toBe(false);

    // Now reverting to original 'Initial Name' makes it dirty compared to new baseline
    form.controls.name.setValue('Initial Name');
    form.controls.name.markAsDirty();
    await flushResources();
    expect(service.isDirty()).toBe(true);
  });

  it('should validate form and touch all controls', () => {
    service.init(form);

    form.controls.name.setValue(''); // Invalid required
    const isValid = service.validate();

    expect(isValid).toBe(false);
    expect(form.controls.name.touched).toBe(true);
    expect(form.controls.email.touched).toBe(true);
  });
});
