import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, input, Output, EventEmitter, signal, output, Type } from '@angular/core';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { DynamicComponentDirective, DynamicAttributes } from './dynamic-component.directive';

// Dummy component to instantiate dynamically
@Component({
  selector: 'vi-test-dynamic',
  standalone: true,
  template: `<div class="test-comp">{{ testInput() }}</div>`
})
class TestDynamicComponent {
  testInput = input('');
  @Output() testOutput = new EventEmitter<string>();
  // eslint-disable-next-line @angular-eslint/no-output-rename
  @Output('aliasedOutput') actualOutput = new EventEmitter<number>();
  newOutput = output<boolean>();
}

// Host component to use the directive
@Component({
  standalone: true,
  imports: [DynamicComponentDirective],
  template: `
    <ng-container
      [viDynamicComponent]="compType()"
      [inputs]="dynamicInputs()"
      [outputs]="dynamicOutputs()"
      [attributes]="dynamicAttributes()">
    </ng-container>
  `
})
class TestHostComponent {
  compType = signal<Type<unknown> | null | undefined>(TestDynamicComponent);
  dynamicInputs = signal<Record<string, unknown>>({});
  dynamicOutputs = signal<Record<string, (event: unknown) => void>>({});
  dynamicAttributes = signal<DynamicAttributes>({});
}

describe('DynamicComponentDirective', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let hostComponent: TestHostComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent, TestDynamicComponent]
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(TestHostComponent);
    hostComponent = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should instantiate the dynamic component', () => {
    const el = fixture.nativeElement.querySelector('.test-comp');
    expect(el).toBeTruthy();
  });

  it('should remove the component if type is set to null', () => {
    hostComponent.compType.set(null);
    fixture.detectChanges();
    
    const el = fixture.nativeElement.querySelector('.test-comp');
    expect(el).toBeFalsy();
  });

  it('should pass inputs to the dynamic component', () => {
    hostComponent.dynamicInputs.set({ testInput: 'Hello World' });
    fixture.detectChanges();
    
    const el = fixture.nativeElement.querySelector('.test-comp');
    expect(el.textContent).toContain('Hello World');
  });

  it('should reset removed input keys when inputs map changes', () => {
    hostComponent.dynamicInputs.set({ testInput: 'Initial Value' });
    fixture.detectChanges();

    const el = fixture.nativeElement.querySelector('.test-comp');
    expect(el.textContent).toContain('Initial Value');

    hostComponent.dynamicInputs.set({});
    fixture.detectChanges();

    expect(el.textContent).not.toContain('Initial Value');
  });

  it('should bind to outputs on the dynamic component', () => {
    const outputSpy = vi.fn();
    hostComponent.dynamicOutputs.set({ testOutput: outputSpy });
    fixture.detectChanges();
    
    const debugEl = fixture.debugElement.childNodes.find(node => node.nativeNode && node.nativeNode.nodeType === 1);
    const dynamicInstance = debugEl?.componentInstance as TestDynamicComponent;
    
    expect(dynamicInstance).toBeTruthy();
    
    dynamicInstance.testOutput.emit('output-value');
    expect(outputSpy).toHaveBeenCalledWith('output-value');
  });

  it('should bind to aliased outputs on the dynamic component', () => {
    const outputSpy = vi.fn();
    hostComponent.dynamicOutputs.set({ aliasedOutput: outputSpy });
    fixture.detectChanges();
    
    const debugEl = fixture.debugElement.childNodes.find(node => node.nativeNode && node.nativeNode.nodeType === 1);
    const dynamicInstance = debugEl?.componentInstance as TestDynamicComponent;
    
    expect(dynamicInstance).toBeTruthy();
    
    dynamicInstance.actualOutput.emit(123);
    expect(outputSpy).toHaveBeenCalledWith(123);
  });

  it('should apply dynamic attributes and classes to the dynamic component element', () => {
    hostComponent.dynamicAttributes.set({
      'data-testid': 'custom-id',
      'aria-label': 'custom-label',
      class: 'applied-class-1 applied-class-2',
      disabled: true
    });
    fixture.detectChanges();

    const el = fixture.nativeElement.querySelector('vi-test-dynamic');
    expect(el).toBeTruthy();
    expect(el.getAttribute('data-testid')).toBe('custom-id');
    expect(el.getAttribute('aria-label')).toBe('custom-label');
    expect(el.getAttribute('disabled')).toBe('');
    expect(el.classList.contains('applied-class-1')).toBe(true);
    expect(el.classList.contains('applied-class-2')).toBe(true);
  });

  it('should clean up dynamic attributes and classes when attributes signal changes', () => {
    hostComponent.dynamicAttributes.set({
      'data-testid': 'initial-id',
      class: 'initial-class'
    });
    fixture.detectChanges();

    const el = fixture.nativeElement.querySelector('vi-test-dynamic');
    expect(el.getAttribute('data-testid')).toBe('initial-id');
    expect(el.classList.contains('initial-class')).toBe(true);

    hostComponent.dynamicAttributes.set({
      'data-testid': null,
      class: ''
    });
    fixture.detectChanges();

    expect(el.getAttribute('data-testid')).toBeNull();
    expect(el.classList.contains('initial-class')).toBe(false);
  });
});
