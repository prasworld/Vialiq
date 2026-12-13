import {
  Directive,
  Injector,
  EnvironmentInjector,
  Type,
  ViewContainerRef,
  ComponentRef,
  Renderer2,
  computed,
  inject,
  input,
  output,
  signal,
  DestroyRef,
  reflectComponentType,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { combineLatest, isObservable, Subscription } from 'rxjs';

export type DynamicInputs = Record<string, unknown>;
export type DynamicOutputs = Record<string, (event: unknown) => void>;
export type DynamicAttributes = Record<string, string | number | boolean | null | undefined>;

@Directive({
  selector: '[viDynamicComponent]',
  standalone: true,
})
export class DynamicComponentDirective<T = unknown> {
  private readonly vcr = inject(ViewContainerRef);
  private readonly renderer = inject(Renderer2);
  private readonly defaultInjector = inject(Injector);
  private readonly defaultEnvInjector = inject(EnvironmentInjector);
  private readonly destroyRef = inject(DestroyRef);

  // 1. Signal Inputs
  readonly component = input<Type<T> | null | undefined>(null, {
    alias: 'viDynamicComponent',
  });
  readonly inputs = input<DynamicInputs>({});
  readonly outputs = input<DynamicOutputs>({});
  readonly attributes = input<DynamicAttributes>({});
  readonly projectableNodes = input<Node[][] | undefined>(undefined, {
    // eslint-disable-next-line @angular-eslint/no-input-rename
    alias: 'viDynamicComponentNodes',
  });

  // Injector Overrides
  readonly injector = input<Injector | undefined>(undefined, {
    alias: 'viDynamicComponentInjector',
  });
  readonly environmentInjector = input<EnvironmentInjector | undefined>(undefined, {
    // eslint-disable-next-line @angular-eslint/no-input-rename
    alias: 'viDynamicComponentEnvInjector',
  });

  // 2. Signal Outputs
  readonly componentCreated = output<ComponentRef<T>>();
  readonly componentDestroyed = output<void>();

  // 3. Internal Reactive State
  private readonly activeComponentRef = signal<ComponentRef<T> | null>(null);
  private readonly lifecycleSpec = computed(() => ({
    compType: this.component(),
    injector: this.injector(),
    environmentInjector: this.environmentInjector(),
    projectableNodes: this.projectableNodes(),
  }));

  private outputSubscriptions = new Subscription();
  private appliedInputKeys = new Set<string>();
  private appliedAttrs: string[] = [];
  private appliedClasses: string[] = [];
  private isDestroying = false;

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.isDestroying = true;
      this.cleanupActiveComponent();
    });

    toObservable(this.lifecycleSpec)
      .pipe(takeUntilDestroyed())
      .subscribe((spec) => this.recreateComponent(spec));

    combineLatest([toObservable(this.activeComponentRef), toObservable(this.inputs)])
      .pipe(takeUntilDestroyed())
      .subscribe(([ref, currentInputs]) => this.syncInputs(ref, currentInputs));

    combineLatest([toObservable(this.activeComponentRef), toObservable(this.outputs)])
      .pipe(takeUntilDestroyed())
      .subscribe(([ref, currentOutputs]) => this.syncOutputs(ref, currentOutputs));

    combineLatest([toObservable(this.activeComponentRef), toObservable(this.attributes)])
      .pipe(takeUntilDestroyed())
      .subscribe(([ref, currentAttrs]) => this.syncAttributes(ref, currentAttrs));
  }

  private recreateComponent(spec: {
    compType: Type<T> | null | undefined;
    injector: Injector | undefined;
    environmentInjector: EnvironmentInjector | undefined;
    projectableNodes: Node[][] | undefined;
  }): void {
    this.cleanupActiveComponent();

    if (!spec.compType) {
      return;
    }

    const ref = this.vcr.createComponent(spec.compType, {
      injector: spec.injector ?? this.defaultInjector,
      environmentInjector: spec.environmentInjector ?? this.defaultEnvInjector,
      projectableNodes: spec.projectableNodes,
    });

    this.activeComponentRef.set(ref);
    this.componentCreated.emit(ref);
  }

  private cleanupActiveComponent(): void {
    this.outputSubscriptions.unsubscribe();
    this.outputSubscriptions = new Subscription();
    this.clearAppliedAttributes(this.activeComponentRef());
    this.appliedInputKeys.clear();

    const prevRef = this.activeComponentRef();
    this.activeComponentRef.set(null);

    if (prevRef) {
      if (!this.isDestroying) {
        this.componentDestroyed.emit();
      }
      prevRef.destroy();
    }

    this.vcr.clear();
  }

  private syncInputs(ref: ComponentRef<T> | null, currentInputs: DynamicInputs): void {
    if (!ref) {
      this.appliedInputKeys.clear();
      return;
    }

    const nextKeys = new Set(Object.keys(currentInputs));
    for (const oldKey of this.appliedInputKeys) {
      if (!nextKeys.has(oldKey)) {
        ref.setInput(oldKey, undefined);
      }
    }

    for (const [key, value] of Object.entries(currentInputs)) {
      ref.setInput(key, value);
    }

    this.appliedInputKeys = nextKeys;
  }

  private syncOutputs(ref: ComponentRef<T> | null, currentOutputs: DynamicOutputs): void {
    this.outputSubscriptions.unsubscribe();
    this.outputSubscriptions = new Subscription();

    const compType = this.component();
    if (ref && compType && currentOutputs) {
      this.bindOutputs(ref.instance, compType, currentOutputs);
    }
  }

  private syncAttributes(ref: ComponentRef<T> | null, currentAttrs: DynamicAttributes): void {
    this.clearAppliedAttributes(ref);

    if (!ref || !currentAttrs) {
      return;
    }

    const hostElement = ref.location.nativeElement;

    for (const [attrName, val] of Object.entries(currentAttrs)) {
      const normalizedAttr = attrName.trim().toLowerCase();
      if (normalizedAttr.startsWith('on') || normalizedAttr === 'srcdoc') {
        continue;
      }

      if (val === null || val === undefined || val === false) {
        if (attrName !== 'class') {
          this.renderer.removeAttribute(hostElement, attrName);
        }
        continue;
      }

      if (attrName === 'class') {
        const classNames = String(val).split(' ').filter(Boolean);
        classNames.forEach((cls) => {
          this.renderer.addClass(hostElement, cls);
          this.appliedClasses.push(cls);
        });
      } else {
        const formattedVal = val === true ? '' : String(val);
        this.renderer.setAttribute(hostElement, attrName, formattedVal);
        this.appliedAttrs.push(attrName);
      }
    }
  }

  private clearAppliedAttributes(ref: ComponentRef<T> | null): void {
    if (ref) {
      const hostElement = ref.location.nativeElement;
      this.appliedAttrs.forEach((attr) => this.renderer.removeAttribute(hostElement, attr));
      this.appliedClasses.forEach((cls) => this.renderer.removeClass(hostElement, cls));
    }
    this.appliedAttrs = [];
    this.appliedClasses = [];
  }

  private bindOutputs(
    instance: unknown,
    componentType: Type<unknown>,
    outputs: DynamicOutputs
  ): void {
    const recordInstance = instance as Record<string, unknown>;
    const mirror = reflectComponentType(componentType);

    // Map alias -> propertyName (e.g. { 'customClick': 'clickEvent' })
    const outputMap = new Map<string, string>();
    if (mirror) {
      for (const out of mirror.outputs) {
        outputMap.set(out.templateName, out.propName);
      }
    }

    for (const [outputKey, handler] of Object.entries(outputs)) {
      if (typeof handler !== 'function') continue;

      // Check alias first, fallback to direct prop name
      const actualPropName = outputMap.get(outputKey) ?? outputKey;
      const emitter = recordInstance[actualPropName];

      if (!emitter) continue;

      if (isObservable(emitter)) {
        this.outputSubscriptions.add(
          emitter.subscribe((event: unknown) => handler(event))
        );
      } else if (
        typeof emitter === 'object' &&
        'subscribe' in emitter &&
        typeof (emitter as { subscribe: (...args: unknown[]) => unknown }).subscribe === 'function'
      ) {
        const sub = (
          emitter as {
            subscribe: (fn: (e: unknown) => void) => { unsubscribe: () => void };
          }
        ).subscribe((event: unknown) => handler(event));

        this.outputSubscriptions.add(() => sub.unsubscribe());
      }
    }
  }
}
