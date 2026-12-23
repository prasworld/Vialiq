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
  SecurityContext,
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { combineLatest, isObservable, Subscription } from 'rxjs';

export type DynamicInputs = Record<string, unknown>;
export type DynamicOutputs = Record<string, (event: unknown) => void>;
export type DynamicAttributes = Record<string, string | number | boolean | null | undefined>;

const URL_ATTRIBUTES = new Set([
  'href',
  'xlink:href',
  'src',
  'action',
  'formaction',
  'poster',
  'data',
  'srcset',
]);
const RESOURCE_URL_ATTRIBUTES = new Set(['src', 'data']);
const SAFE_URL_SCHEMES = new Set(['http:', 'https:', 'mailto:', 'tel:']);
const SAFE_RESOURCE_URL_SCHEMES = new Set(['http:', 'https:']);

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
  private readonly sanitizer = inject(DomSanitizer);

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
  private appliedAttrs = new Map<string, string | null>();
  private appliedClasses = new Map<string, boolean>();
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
          if (!this.appliedAttrs.has(attrName)) {
            this.appliedAttrs.set(attrName, hostElement.getAttribute(attrName));
          }
          this.renderer.removeAttribute(hostElement, attrName);
        }
        continue;
      }

      if (attrName === 'class') {
        const classNames = String(val).split(' ').filter(Boolean);
        classNames.forEach((cls) => {
          if (!this.appliedClasses.has(cls)) {
            this.appliedClasses.set(cls, hostElement.classList.contains(cls));
          }
          this.renderer.addClass(hostElement, cls);
        });
      } else {
        const formattedVal = val === true ? '' : String(val);
        const safeVal = URL_ATTRIBUTES.has(normalizedAttr)
          ? this.sanitizeUrlAttribute(normalizedAttr, formattedVal)
          : formattedVal;
        if (!this.appliedAttrs.has(attrName)) {
          this.appliedAttrs.set(attrName, hostElement.getAttribute(attrName));
        }
        if (safeVal === null) {
          this.renderer.removeAttribute(hostElement, attrName);
          continue;
        }
        this.renderer.setAttribute(hostElement, attrName, safeVal);
      }
    }
  }

  private clearAppliedAttributes(ref: ComponentRef<T> | null): void {
    if (ref) {
      const hostElement = ref.location.nativeElement;
      this.appliedAttrs.forEach((prevValue, attr) => {
        if (prevValue === null) {
          this.renderer.removeAttribute(hostElement, attr);
        } else {
          this.renderer.setAttribute(hostElement, attr, prevValue);
        }
      });
      this.appliedClasses.forEach((wasPresent, cls) => {
        if (!wasPresent) {
          this.renderer.removeClass(hostElement, cls);
        }
      });
    }
    this.appliedAttrs.clear();
    this.appliedClasses.clear();
  }

  private sanitizeUrlAttribute(normalizedAttr: string, rawValue: string): string | null {
    if (normalizedAttr === 'srcset') {
      const candidates = rawValue.split(',').map((entry) => entry.trim()).filter(Boolean);
      if (candidates.length === 0) {
        return null;
      }
      const safeCandidates: string[] = [];
      for (const candidate of candidates) {
        const spaceIdx = candidate.search(/\s/);
        const urlPart = spaceIdx === -1 ? candidate : candidate.slice(0, spaceIdx);
        const descriptorPart = spaceIdx === -1 ? '' : candidate.slice(spaceIdx);
        const safeUrl = this.sanitizeSingleUrl(normalizedAttr, urlPart);
        if (safeUrl === null) {
          return null;
        }
        safeCandidates.push(`${safeUrl}${descriptorPart}`);
      }
      return safeCandidates.join(', ');
    }

    return this.sanitizeSingleUrl(normalizedAttr, rawValue);
  }

  private sanitizeSingleUrl(normalizedAttr: string, rawValue: string): string | null {
    // Strip ASCII control characters before checking scheme or protocol-relative prefix.
    // eslint-disable-next-line no-control-regex
    const cleaned = rawValue.replace(/[\u0000-\u001F\u007F]+/g, '').trim();
    if (!cleaned) {
      return '';
    }

    // Reject protocol-relative and backslash-prefixed URLs (e.g. //evil.com, \\evil.com, /\evil.com)
    if (cleaned.startsWith('//') || cleaned.startsWith('\\\\') || cleaned.startsWith('/\\')) {
      return null;
    }

    // Check explicit scheme if ':' appears before '/', '?', or '#'
    const schemeMatch = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(cleaned);
    if (schemeMatch) {
      const colonIdx = schemeMatch[0].length - 1;
      const firstDelimiter = cleaned.search(/[/?#]/);
      if (firstDelimiter === -1 || colonIdx < firstDelimiter) {
        const scheme = `${schemeMatch[1].toLowerCase()}:`;
        const allowedSchemes = RESOURCE_URL_ATTRIBUTES.has(normalizedAttr)
          ? SAFE_RESOURCE_URL_SCHEMES
          : SAFE_URL_SCHEMES;
        if (!allowedSchemes.has(scheme)) {
          return null;
        }
      }
    }

    const sanitized = this.sanitizer.sanitize(SecurityContext.URL, cleaned);
    if (!sanitized || sanitized.toLowerCase().startsWith('unsafe:')) {
      return null;
    }

    return sanitized;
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
