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

  it('should block unsafe URL-valued attributes and allow safe URLs', () => {
    hostComponent.dynamicAttributes.set({
      href: 'javascript:alert(1)',
      'xlink:href': 'java\nscript:alert(1)',
      src: 'data:text/html,<script>alert(1)</script>',
      action: '//evil.example/steal',
      formaction: 'vbscript:msgbox(1)',
      srcset: 'https://cdn.example/ok.png 1x, javascript:alert(1) 2x',
      'data-safe-href': 'https://example.com/ok',
    });
    fixture.detectChanges();

    const el = fixture.nativeElement.querySelector('vi-test-dynamic') as HTMLElement;
    expect(el.getAttribute('href')).toBeNull();
    expect(el.getAttribute('xlink:href')).toBeNull();
    expect(el.getAttribute('src')).toBeNull();
    expect(el.getAttribute('action')).toBeNull();
    expect(el.getAttribute('formaction')).toBeNull();
    expect(el.getAttribute('srcset')).toBeNull();
    expect(el.getAttribute('data-safe-href')).toBe('https://example.com/ok');

    hostComponent.dynamicAttributes.set({
      href: 'https://example.com/docs',
      src: '/assets/logo.svg',
      srcset: '/assets/a.png 1x, https://cdn.example/b.png 2x',
    });
    fixture.detectChanges();

    expect(el.getAttribute('href')).toBe('https://example.com/docs');
    expect(el.getAttribute('src')).toBe('/assets/logo.svg');
    expect(el.getAttribute('srcset')).toBe('/assets/a.png 1x, https://cdn.example/b.png 2x');
  });

  it('should enforce scheme rules per attribute and handle relative/obfuscated URLs', () => {
    hostComponent.dynamicAttributes.set({
      href: 'mailto:support@vialiq.com',
      'xlink:href': 'tel:+15551234567',
      src: 'mailto:support@vialiq.com',
      data: 'tel:+15551234567',
      poster: '\\\\evil.example/poster.png',
      action: '/\\evil.example/submit',
      srcset: '   ',
    });
    fixture.detectChanges();

    const el = fixture.nativeElement.querySelector('vi-test-dynamic') as HTMLElement;
    expect(el.getAttribute('href')).toBe('mailto:support@vialiq.com');
    expect(el.getAttribute('xlink:href')).toBe('tel:+15551234567');
    expect(el.getAttribute('src')).toBeNull();
    expect(el.getAttribute('data')).toBeNull();
    expect(el.getAttribute('poster')).toBeNull();
    expect(el.getAttribute('action')).toBeNull();
    expect(el.getAttribute('srcset')).toBeNull();

    // Safe relative/anchor/query URLs remain allowed; updating to unsafe removes prior value
    hostComponent.dynamicAttributes.set({
      href: '#section-1',
      action: '?step=2',
      src: './images/icon.png',
    });
    fixture.detectChanges();

    expect(el.getAttribute('href')).toBe('#section-1');
    expect(el.getAttribute('action')).toBe('?step=2');
    expect(el.getAttribute('src')).toBe('./images/icon.png');

    hostComponent.dynamicAttributes.set({
      href: 'javascript:void(0)',
    });
    fixture.detectChanges();

    expect(el.getAttribute('href')).toBeNull();
  });

  it('should restore pre-existing host attributes and classes when dynamic attributes are cleared', () => {
    const el = fixture.nativeElement.querySelector('vi-test-dynamic') as HTMLElement;
    el.setAttribute('role', 'region');
    el.classList.add('host-existing');

    hostComponent.dynamicAttributes.set({
      role: 'dialog',
      class: 'host-existing dynamic-only',
    });
    fixture.detectChanges();

    expect(el.getAttribute('role')).toBe('dialog');
    expect(el.classList.contains('host-existing')).toBe(true);
    expect(el.classList.contains('dynamic-only')).toBe(true);

    hostComponent.dynamicAttributes.set({});
    fixture.detectChanges();

    expect(el.getAttribute('role')).toBe('region');
    expect(el.classList.contains('host-existing')).toBe(true);
    expect(el.classList.contains('dynamic-only')).toBe(false);
  });
});
