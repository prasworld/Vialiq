import { b } from './iframe-BLHytgPf.js';
import './vi-kebab-menu-C5f6UqqA.js';
import './preload-helper-D5QYaGzd.js';
import './vi-element-BaAn6rgr.js';
import './vi-button-CFiPce-U.js';
import './state-BMBmzhZx.js';
import './focusable-mixin-DkKvOjpm.js';
import './vi-divider-oFPKPpxu.js';
import './class-map-Cuom2kcs.js';
import './directive-BKuZRRPO.js';
import './style-map-CSvhckfE.js';
import './vi-dropdown-D2r689P0.js';
import './vi-popover-CpueAVbu.js';
import './query-CHb9Ft_d.js';
import './base-Cl6v8-BZ.js';
import './floating-ui.dom-zHt8G71M.js';
import './vi-icon-Do1uUdfc.js';
import './registry-CeXOZkT9.js';
import './vi-menu-item-BG7apMoi.js';

const DEFAULT_ITEMS = [
    {
        id: 'edit',
        label: 'Edit Tenant',
        icon: 'pencil'
    },
    {
        id: 'products',
        label: 'Manage Products',
        icon: 'box'
    },
    {
        id: 'audit',
        label: 'View Audit Trail',
        icon: 'time-past'
    },
    {
        id: 'div',
        label: '',
        divider: true
    },
    {
        id: 'suspend',
        label: 'Suspend Tenant',
        icon: 'lock',
        danger: true
    }
];
const meta = {
    title: 'Components/Kebab Menu',
    component: 'vi-kebab-menu',
    tags: [
        'autodocs'
    ],
    argTypes: {
        size: {
            control: 'select',
            options: [
                'sm',
                'md',
                'lg'
            ]
        },
        placement: {
            control: 'select',
            options: [
                'bottom-end',
                'bottom-start',
                'top-end',
                'top-start'
            ]
        },
        disabled: {
            control: 'boolean'
        }
    }
};
const Default = {
    args: {
        size: 'sm',
        placement: 'bottom-end',
        disabled: false
    },
    render: (args)=>b`
    <div style="display: flex; justify-content: flex-end; padding: 24px 80px;">
      <vi-kebab-menu
        .size=${args.size}
        .placement=${args.placement}
        ?disabled=${args.disabled}
        .items=${DEFAULT_ITEMS}
      ></vi-kebab-menu>
    </div>
  `
};
const Slotted = {
    render: ()=>b`
    <div style="display: flex; justify-content: flex-end; padding: 24px 80px;">
      <vi-kebab-menu aria-label="Row actions">
        <vi-menu-item value="edit">Edit</vi-menu-item>
        <vi-menu-item value="queries">Queries</vi-menu-item>
        <vi-divider></vi-divider>
        <vi-menu-item value="delete" danger>Delete</vi-menu-item>
      </vi-kebab-menu>
    </div>
  `
};
const Disabled = {
    render: ()=>b`
    <div style="padding: 24px;">
      <vi-kebab-menu .items=${DEFAULT_ITEMS} disabled></vi-kebab-menu>
    </div>
  `
};
Default.parameters = {
    ...Default.parameters,
    docs: {
        ...Default.parameters?.docs,
        source: {
            originalSource: "{\n  args: {\n    size: 'sm',\n    placement: 'bottom-end',\n    disabled: false\n  },\n  render: args => html`\n    <div style=\"display: flex; justify-content: flex-end; padding: 24px 80px;\">\n      <vi-kebab-menu\n        .size=${args.size}\n        .placement=${args.placement}\n        ?disabled=${args.disabled}\n        .items=${DEFAULT_ITEMS}\n      ></vi-kebab-menu>\n    </div>\n  `\n}",
            ...Default.parameters?.docs?.source
        }
    }
};
Slotted.parameters = {
    ...Slotted.parameters,
    docs: {
        ...Slotted.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <div style=\"display: flex; justify-content: flex-end; padding: 24px 80px;\">\n      <vi-kebab-menu aria-label=\"Row actions\">\n        <vi-menu-item value=\"edit\">Edit</vi-menu-item>\n        <vi-menu-item value=\"queries\">Queries</vi-menu-item>\n        <vi-divider></vi-divider>\n        <vi-menu-item value=\"delete\" danger>Delete</vi-menu-item>\n      </vi-kebab-menu>\n    </div>\n  `\n}",
            ...Slotted.parameters?.docs?.source
        }
    }
};
Disabled.parameters = {
    ...Disabled.parameters,
    docs: {
        ...Disabled.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <div style=\"padding: 24px;\">\n      <vi-kebab-menu .items=${DEFAULT_ITEMS} disabled></vi-kebab-menu>\n    </div>\n  `\n}",
            ...Disabled.parameters?.docs?.source
        }
    }
};
const __namedExportsOrder = ["Default","Slotted","Disabled"];

export { Default, Disabled, Slotted, __namedExportsOrder, meta as default };
