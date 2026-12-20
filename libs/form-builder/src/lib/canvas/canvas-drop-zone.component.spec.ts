import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ComponentRef } from '@angular/core';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { CanvasDropZoneComponent } from './canvas-drop-zone.component';
import { BuilderStateService } from '../services/builder-state.service';
import { FormSchemaService } from '../services/form-schema.service';
import { BuilderRegistryService } from '../registry/builder-registry.service';
import { KeyGeneratorService } from '../services/key-generator.service';
import { dropTargetForElements } from '@atlaskit/pragmatic-drag-and-drop/element/adapter';

vi.mock('@atlaskit/pragmatic-drag-and-drop/element/adapter', () => ({
  dropTargetForElements: vi.fn(() => () => {}) // return a cleanup function
}));

describe('CanvasDropZoneComponent', () => {
  let component: CanvasDropZoneComponent;
  let fixture: ComponentFixture<CanvasDropZoneComponent>;
  let componentRef: ComponentRef<CanvasDropZoneComponent>;

  beforeEach(async () => {
    vi.clearAllMocks();

    await TestBed.configureTestingModule({
      imports: [CanvasDropZoneComponent],
      providers: [BuilderStateService, FormSchemaService, BuilderRegistryService, KeyGeneratorService]
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(CanvasDropZoneComponent);
    component = fixture.componentInstance;
    componentRef = fixture.componentRef;

    // Provide inputs
    componentRef.setInput('index', 0);
    componentRef.setInput('parentId', 'test-parent');

    fixture.detectChanges();
  });

  it('should create and initialize drop target', () => {
    expect(component).toBeTruthy();
    expect(dropTargetForElements).toHaveBeenCalledOnce();
  });

  it('should provide correct data to drop target', () => {
    const config = vi.mocked(dropTargetForElements).mock.calls[0][0];
    const data = config.getData({ input: null, element: document.createElement('div'), source: {} as any });
    expect(data).toEqual(expect.objectContaining({
      parentId: 'test-parent',
      index: 0
    }));
  });

  it('should update isDragOver state on drag enter and leave', () => {
    const config = vi.mocked(dropTargetForElements).mock.calls[0][0];

    expect(component.isDragOver()).toBe(false);

    if (config.onDragEnter) {
      config.onDragEnter({} as any);
    }
    expect(component.isDragOver()).toBe(true);

    if (config.onDragLeave) {
      config.onDragLeave({} as any);
    }
    expect(component.isDragOver()).toBe(false);
  });

  it('should reset isDragOver on drop', () => {
    const config = vi.mocked(dropTargetForElements).mock.calls[0][0];

    component.isDragOver.set(true);

    if (config.onDrop) {
      config.onDrop({} as any);
    }
    expect(component.isDragOver()).toBe(false);
  });

  it('should cleanup on destroy', () => {
    const cleanupMock = vi.fn();
    vi.mocked(dropTargetForElements).mockReturnValueOnce(cleanupMock);

    // recreate to get the new mock
    fixture = TestBed.createComponent(CanvasDropZoneComponent);
    componentRef = fixture.componentRef;
    componentRef.setInput('index', 0);
    fixture.detectChanges();

    fixture.componentInstance.ngOnDestroy();
    expect(cleanupMock).toHaveBeenCalledOnce();
  });

  it('should toggle data-dragging attribute on host element when state.isDragging changes', () => {
    const state = TestBed.inject(BuilderStateService);
    expect(fixture.nativeElement.hasAttribute('data-dragging')).toBe(false);

    state.setDragging(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.hasAttribute('data-dragging')).toBe(true);

    state.setDragging(false);
    fixture.detectChanges();
    expect(fixture.nativeElement.hasAttribute('data-dragging')).toBe(false);
  });

  describe('canDrop', () => {
    it('rejects drags from a different builderId', () => {
      const config = vi.mocked(dropTargetForElements).mock.calls[0][0];
      const allowed = config.canDrop?.({
        source: { data: { builderId: 'other-builder', descriptorType: 'text-input' } },
      } as any);
      expect(allowed).toBe(false);
    });

    it('rejects canvas drags when node is not found', () => {
      const state = TestBed.inject(BuilderStateService);
      const config = vi.mocked(dropTargetForElements).mock.calls[0][0];
      const allowed = config.canDrop?.({
        source: { data: { builderId: state.builderId, source: 'canvas', nodeId: 'missing' } },
      } as any);
      expect(allowed).toBe(false);
    });

    it('rejects drags with missing sourceType', () => {
      const state = TestBed.inject(BuilderStateService);
      const config = vi.mocked(dropTargetForElements).mock.calls[0][0];
      const allowed = config.canDrop?.({
        source: { data: { builderId: state.builderId } },
      } as any);
      expect(allowed).toBe(false);
    });

    it('enforces disallowedChildren and allowedChildren on parent descriptor', () => {
      const state = TestBed.inject(BuilderStateService);
      const schemaService = TestBed.inject(FormSchemaService);
      const registry = TestBed.inject(BuilderRegistryService);

      schemaService.addComponent(null, 0, {
        id: 'test-parent',
        type: 'restricted-parent',
        label: 'Parent',
        components: [],
        layoutConfig: {},
      });
      schemaService.addComponent(null, 1, {
        id: 'drag-node',
        type: 'blocked-child',
        label: 'Child',
      });

      const spy = vi.spyOn(registry, 'getByType').mockReturnValue({
        type: 'restricted-parent',
        label: 'Parent',
        category: 'layout',
        icon: 'box',
        disallowedChildren: ['blocked-child'],
        allowedChildren: ['allowed-child'],
        defaultSchema: () => ({ type: 'restricted-parent', label: 'Parent' }),
      } as any);

      const config = vi.mocked(dropTargetForElements).mock.calls[0][0];

      // Blocked via canvas drag
      expect(
        config.canDrop?.({
          source: { data: { builderId: state.builderId, source: 'canvas', nodeId: 'drag-node' } },
        } as any),
      ).toBe(false);

      // Blocked via allowedChildren whitelist
      expect(
        config.canDrop?.({
          source: { data: { builderId: state.builderId, descriptorType: 'other-child' } },
        } as any),
      ).toBe(false);

      // Allowed child passes
      expect(
        config.canDrop?.({
          source: { data: { builderId: state.builderId, descriptorType: 'allowed-child' } },
        } as any),
      ).toBe(true);

      spy.mockRestore();
    });

    it('allows drop when no parentId is set and sourceType is present', () => {
      const state = TestBed.inject(BuilderStateService);
      componentRef.setInput('parentId', null);
      fixture.detectChanges();
      const config = vi.mocked(dropTargetForElements).mock.calls[0][0];

      expect(
        config.canDrop?.({
          source: { data: { builderId: state.builderId, descriptorType: 'text-input' } },
        } as any),
      ).toBe(true);
    });
  });
});
