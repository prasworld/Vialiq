import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ComponentRef } from '@angular/core';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { FormSettingsPanelComponent } from './form-settings-panel.component';
import { FormSchemaService } from '../services/form-schema.service';
import { KeyGeneratorService } from '../services/key-generator.service';
import { ExtensionRegistryService } from '../services/extension-registry.service';
import { BuilderStateService } from '../services/builder-state.service';

describe('FormSettingsPanelComponent', () => {
  let component: FormSettingsPanelComponent;
  let fixture: ComponentFixture<FormSettingsPanelComponent>;
  let componentRef: ComponentRef<FormSettingsPanelComponent>;
  let schemaService: FormSchemaService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormSettingsPanelComponent],
      providers: [FormSchemaService, KeyGeneratorService, ExtensionRegistryService, BuilderStateService]
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(FormSettingsPanelComponent);
    component = fixture.componentInstance;
    componentRef = fixture.componentRef;
    schemaService = TestBed.inject(FormSchemaService);
    
    componentRef.setInput('schema', {
      title: 'Test Form',
      display: 'form',
      components: [],
      settings: {}
    });
    
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('updateTitle', () => {
    it('should update title from CustomEvent', () => {
      const patchSpy = vi.spyOn(schemaService, 'patchFormSchema');
      const event = new CustomEvent('change', { detail: { value: 'New Title' } });
      
      component.updateTitle(event);
      expect(patchSpy).toHaveBeenCalledWith({ title: 'New Title' });
    });

    it('should update title from HTMLInputElement', () => {
      const patchSpy = vi.spyOn(schemaService, 'patchFormSchema');
      const inputElement = document.createElement('input');
      inputElement.type = 'text';
      inputElement.value = 'New Title from Input';
      
      const event = { target: inputElement } as unknown as Event;
      Object.setPrototypeOf(event, Event.prototype);
      
      component.updateTitle(event);
      expect(patchSpy).toHaveBeenCalledWith({ title: 'New Title from Input' });
    });

    it('should update title from primitive value', () => {
      const patchSpy = vi.spyOn(schemaService, 'patchFormSchema');
      component.updateTitle('Direct Title');
      expect(patchSpy).toHaveBeenCalledWith({ title: 'Direct Title' });
    });

    it('should not update title if value is not a string', () => {
      const patchSpy = vi.spyOn(schemaService, 'patchFormSchema');
      component.updateTitle(123);
      expect(patchSpy).not.toHaveBeenCalled();
    });
  });

  describe('updateDisplay', () => {
    it('should update display if valid value', () => {
      const patchSpy = vi.spyOn(schemaService, 'patchFormSchema');
      component.updateDisplay('wizard');
      expect(patchSpy).toHaveBeenCalledWith({ display: 'wizard' });
    });

    it('should not update display if invalid value', () => {
      const patchSpy = vi.spyOn(schemaService, 'patchFormSchema');
      component.updateDisplay('invalid-display');
      expect(patchSpy).not.toHaveBeenCalled();
    });
  });

  describe('updateValidateOn', () => {
    it('should update validateOn setting', () => {
      const patchSpy = vi.spyOn(schemaService, 'patchFormSchema');
      component.updateValidateOn('onBlur');
      expect(patchSpy).toHaveBeenCalledWith({
        settings: { validateOn: 'onBlur' }
      });
    });

    it('should preserve other settings when updating validateOn', () => {
      const patchSpy = vi.spyOn(schemaService, 'patchFormSchema');
      
      componentRef.setInput('schema', {
        title: 'Test Form',
        display: 'form',
        components: [],
        settings: {
          clearOnHide: true,
          submitContext: 'json'
        }
      });
      
      component.updateValidateOn('onChange');
      expect(patchSpy).toHaveBeenCalledWith({
        settings: {
          clearOnHide: true,
          submitContext: 'json',
          validateOn: 'onChange'
        }
      });
    });
    
    it('should handle CustomEvent but not patch on invalid value', () => {
      const patchSpy = vi.spyOn(schemaService, 'patchFormSchema');
      const event = new CustomEvent('change', { detail: { checked: true } });
      
      component.updateValidateOn(event);
      expect(patchSpy).not.toHaveBeenCalled();
    });
  });

  describe('groupedExtensions and onMetadataChange', () => {
    it('should group applicable form extensions by section', () => {
      const extRegistry = TestBed.inject(ExtensionRegistryService);
      vi.spyOn(extRegistry.extensions, 'value').mockReturnValue([
        { key: 'ext1', label: 'Ext 1', type: 'text', appliesTo: ['form'], section: 'Custom' },
        { key: 'ext2', label: 'Ext 2', type: 'text', appliesTo: ['form'] },
        { key: 'ext3', label: 'Ext 3', type: 'text', appliesTo: ['field'] },
      ] as any);

      const localFixture = TestBed.createComponent(FormSettingsPanelComponent);
      localFixture.componentRef.setInput('schema', {
        title: 'Test Form',
        display: 'form',
        components: [],
        settings: {},
      });
      localFixture.detectChanges();

      expect(localFixture.componentInstance.groupedExtensions()).toEqual([
        {
          section: 'Custom',
          fields: [{ key: 'ext1', label: 'Ext 1', type: 'text', appliesTo: ['form'], section: 'Custom' }],
        },
        {
          section: 'Advanced',
          fields: [{ key: 'ext2', label: 'Ext 2', type: 'text', appliesTo: ['form'] }],
        },
      ]);
    });

    it('should update metadata preserving existing entries and handle checkbox/detail events', () => {
      const patchSpy = vi.spyOn(schemaService, 'patchFormSchema');
      componentRef.setInput('schema', {
        title: 'Test Form',
        display: 'form',
        components: [],
        settings: {},
        metadata: { existing: 'yes' },
      });

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = true;
      const checkboxEvent = { target: checkbox } as unknown as Event;
      Object.setPrototypeOf(checkboxEvent, Event.prototype);

      component.onMetadataChange('flag', checkboxEvent);
      expect(patchSpy).toHaveBeenCalledWith({
        metadata: { existing: 'yes', flag: true },
      });

      component.onMetadataChange('raw', new CustomEvent('change', { detail: 'raw-val' }));
      expect(patchSpy).toHaveBeenCalledWith({
        metadata: { existing: 'yes', raw: 'raw-val' },
      });
    });
  });
});
