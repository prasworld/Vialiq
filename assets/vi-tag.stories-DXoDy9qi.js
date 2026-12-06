import { b } from './iframe-C3HjtcyI.js';
import './vi-tag-CRrq0T-T.js';
import './vi-icon-D-ZWiPJI.js';
import './preload-helper-D5QYaGzd.js';
import './vi-element-CzcPxgZw.js';
import './class-map-Bke171H_.js';
import './directive-BKuZRRPO.js';
import './vi-button-xYELqXo-.js';
import './state-DXXraPZc.js';
import './focusable-mixin-DkKvOjpm.js';
import './registry-CeXOZkT9.js';
import './check-D9SDO18H.js';
import './x-3JmBhc9n.js';

const meta = {
    title: 'Components/Tag',
    tags: [
        'autodocs'
    ],
    argTypes: {
        variant: {
            control: 'select',
            options: [
                'neutral',
                'primary',
                'success',
                'warning',
                'danger',
                'info',
                'contrast'
            ],
            description: 'Colour variant theme'
        },
        appearance: {
            control: 'select',
            options: [
                'subtle',
                'outline',
                'solid'
            ],
            description: 'Visual appearance mode'
        },
        size: {
            control: 'select',
            options: [
                'xs',
                'sm',
                'md',
                'lg'
            ],
            description: 'Tag size'
        },
        pill: {
            control: 'boolean',
            description: 'Fully rounded pill shape'
        },
        dot: {
            control: 'boolean',
            description: 'Status dot indicator prefix'
        },
        count: {
            control: 'number',
            description: 'Numeric counter badge suffix'
        },
        removable: {
            control: 'boolean',
            description: 'Show remove button'
        },
        selectable: {
            control: 'boolean',
            description: 'Interactive filter selection mode'
        },
        selected: {
            control: 'boolean',
            description: 'Selected/active state'
        },
        disabled: {
            control: 'boolean',
            description: 'Disable tag interactions'
        }
    },
    args: {
        variant: 'primary',
        appearance: 'subtle',
        size: 'md',
        pill: false,
        dot: false,
        removable: false,
        selectable: false,
        selected: false,
        disabled: false
    },
    render: (args)=>b`
    <vi-tag
      variant=${args.variant}
      appearance=${args.appearance}
      size=${args.size}
      ?pill=${args.pill}
      ?dot=${args.dot}
      .count=${args.count}
      ?removable=${args.removable}
      ?selectable=${args.selectable}
      ?selected=${args.selected}
      ?disabled=${args.disabled}
    >
      Site 001
    </vi-tag>
  `
};
const Standard = {};
const Appearances = {
    render: ()=>b`
    <div style="display: flex; flex-direction: column; gap: 1rem;">
      <div>
        <h4 style="margin-bottom: 0.5rem; font-family: sans-serif;">
          Subtle (Default)
        </h4>
        <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
          <vi-tag variant="neutral" appearance="subtle">Neutral</vi-tag>
          <vi-tag variant="primary" appearance="subtle">Primary</vi-tag>
          <vi-tag variant="success" appearance="subtle">Success</vi-tag>
          <vi-tag variant="warning" appearance="subtle">Warning</vi-tag>
          <vi-tag variant="danger" appearance="subtle">Danger</vi-tag>
          <vi-tag variant="info" appearance="subtle">Info</vi-tag>
          <vi-tag variant="contrast" appearance="subtle">Contrast</vi-tag>
        </div>
      </div>

      <div>
        <h4 style="margin-bottom: 0.5rem; font-family: sans-serif;">Outline</h4>
        <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
          <vi-tag variant="neutral" appearance="outline">Neutral</vi-tag>
          <vi-tag variant="primary" appearance="outline">Primary</vi-tag>
          <vi-tag variant="success" appearance="outline">Success</vi-tag>
          <vi-tag variant="warning" appearance="outline">Warning</vi-tag>
          <vi-tag variant="danger" appearance="outline">Danger</vi-tag>
          <vi-tag variant="info" appearance="outline">Info</vi-tag>
          <vi-tag variant="contrast" appearance="outline">Contrast</vi-tag>
        </div>
      </div>

      <div>
        <h4 style="margin-bottom: 0.5rem; font-family: sans-serif;">
          Solid (High Contrast)
        </h4>
        <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
          <vi-tag variant="neutral" appearance="solid">Neutral</vi-tag>
          <vi-tag variant="primary" appearance="solid">Primary</vi-tag>
          <vi-tag variant="success" appearance="solid">Success</vi-tag>
          <vi-tag variant="warning" appearance="solid">Warning</vi-tag>
          <vi-tag variant="danger" appearance="solid">Danger</vi-tag>
          <vi-tag variant="info" appearance="solid">Info</vi-tag>
          <vi-tag variant="contrast" appearance="solid">Contrast</vi-tag>
        </div>
      </div>
    </div>
  `
};
const Shapes = {
    render: ()=>b`
    <div style="display: flex; flex-direction: column; gap: 1rem;">
      <div>
        <h4 style="margin-bottom: 0.5rem; font-family: sans-serif;">
          Standard Rounded (4px)
        </h4>
        <div style="display: flex; gap: 0.5rem;">
          <vi-tag variant="primary">Filter: Baseline</vi-tag>
          <vi-tag variant="success" removable>Site 101</vi-tag>
          <vi-tag variant="warning" dot>Query Pending</vi-tag>
        </div>
      </div>
      <div>
        <h4 style="margin-bottom: 0.5rem; font-family: sans-serif;">
          Pill Shape (9999px)
        </h4>
        <div style="display: flex; gap: 0.5rem;">
          <vi-tag pill variant="primary">Filter: Baseline</vi-tag>
          <vi-tag pill variant="success" removable>Site 101</vi-tag>
          <vi-tag pill variant="warning" dot>Query Pending</vi-tag>
        </div>
      </div>
    </div>
  `
};
const Sizes = {
    render: ()=>b`
    <div style="display: flex; align-items: center; gap: 0.75rem;">
      <vi-tag size="xs" variant="primary" dot removable>XS (16px)</vi-tag>
      <vi-tag size="sm" variant="primary" dot removable>Small (20px)</vi-tag>
      <vi-tag size="md" variant="primary" dot removable>Medium (24px)</vi-tag>
      <vi-tag size="lg" variant="primary" dot removable>Large (28px)</vi-tag>
    </div>
  `
};
const StatusDots = {
    render: ()=>b`
    <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
      <vi-tag dot variant="success" appearance="subtle">Online</vi-tag>
      <vi-tag dot variant="warning" appearance="subtle">Sync Pending</vi-tag>
      <vi-tag dot variant="danger" appearance="subtle">Offline Error</vi-tag>
      <vi-tag dot variant="info" appearance="subtle">Processing</vi-tag>
    </div>
  `
};
const SelectableFilterChips = {
    render: ()=>b`
    <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
      <vi-tag selectable selected pill variant="primary">All Sites</vi-tag>
      <vi-tag selectable pill variant="neutral">Screening</vi-tag>
      <vi-tag selectable pill variant="neutral">Enrolled</vi-tag>
      <vi-tag selectable pill variant="neutral">Completed</vi-tag>
      <vi-tag selectable pill variant="neutral">Discontinued</vi-tag>
    </div>
  `
};
const WithIconsAndAvatars = {
    render: ()=>b`
    <div style="display: flex; gap: 0.75rem; flex-wrap: wrap;">
      <vi-tag variant="primary" removable>
        <vi-icon slot="icon" name="user" size="12"></vi-icon>
        Dr. Smith (Investigator)
      </vi-tag>
      <vi-tag variant="neutral" .count=${14} pill> Open Queries </vi-tag>
      <vi-tag variant="info" removable .count=${3}>
        Protocol Amendments
      </vi-tag>
    </div>
  `
};
const CustomSizingAndStyles = {
    render: ()=>b`
    <style>
      .tag-hero-xl {
        --vi-tag-height: 36px;
        --vi-tag-padding-x: 16px;
        --vi-tag-border-radius: 8px;
        --vi-tag-font-size: 15px;
        --vi-tag-gap: 10px;
        --vi-tag-avatar-size: 22px;
        --vi-tag-icon-size: 20px;
        --vi-tag-remove-size: 24px;
      }
      .tag-edc-compact {
        --vi-tag-height: 16px;
        --vi-tag-padding-x: 5px;
        --vi-tag-font-size: 9px;
        --vi-tag-border-radius: 3px;
        --vi-tag-gap: 3px;
        --vi-tag-remove-size: 10px;
      }
      .tag-custom-brand {
        --vi-tag-primary-bg: #f0f9ff;
        --vi-tag-primary-color: #0284c7;
        --vi-tag-primary-border: #7dd3fc;
      }
    </style>
    <div style="display: flex; flex-direction: column; gap: 1.25rem;">
      <div>
        <div
          style="font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 0.5rem;"
        >
          1. Extra Large Hero Tag (--vi-tag-height: 36px)
        </div>
        <vi-tag
          class="tag-hero-xl"
          variant="primary"
          dot
          removable
          .count=${42}
        >
          <vi-icon slot="icon" name="user" size="18"></vi-icon>
          Hero XL Tag
        </vi-tag>
      </div>

      <div>
        <div
          style="font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 0.5rem;"
        >
          2. Ultra-Compact Grid Tag (--vi-tag-height: 16px)
        </div>
        <vi-tag class="tag-edc-compact" variant="info" dot>
          Compact EDC Tag
        </vi-tag>
      </div>

      <div>
        <div
          style="font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 0.5rem;"
        >
          3. Custom Branded Color Theme Tag (CSS Variable Overrides)
        </div>
        <vi-tag
          class="tag-custom-brand"
          variant="primary"
          removable
          pill
          .count=${7}
        >
          Custom Sky Blue Tag
        </vi-tag>
      </div>
    </div>
  `
};
Standard.parameters = {
    ...Standard.parameters,
    docs: {
        ...Standard.parameters?.docs,
        source: {
            originalSource: "{}",
            ...Standard.parameters?.docs?.source
        }
    }
};
Appearances.parameters = {
    ...Appearances.parameters,
    docs: {
        ...Appearances.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <div style=\"display: flex; flex-direction: column; gap: 1rem;\">\n      <div>\n        <h4 style=\"margin-bottom: 0.5rem; font-family: sans-serif;\">\n          Subtle (Default)\n        </h4>\n        <div style=\"display: flex; gap: 0.5rem; flex-wrap: wrap;\">\n          <vi-tag variant=\"neutral\" appearance=\"subtle\">Neutral</vi-tag>\n          <vi-tag variant=\"primary\" appearance=\"subtle\">Primary</vi-tag>\n          <vi-tag variant=\"success\" appearance=\"subtle\">Success</vi-tag>\n          <vi-tag variant=\"warning\" appearance=\"subtle\">Warning</vi-tag>\n          <vi-tag variant=\"danger\" appearance=\"subtle\">Danger</vi-tag>\n          <vi-tag variant=\"info\" appearance=\"subtle\">Info</vi-tag>\n          <vi-tag variant=\"contrast\" appearance=\"subtle\">Contrast</vi-tag>\n        </div>\n      </div>\n\n      <div>\n        <h4 style=\"margin-bottom: 0.5rem; font-family: sans-serif;\">Outline</h4>\n        <div style=\"display: flex; gap: 0.5rem; flex-wrap: wrap;\">\n          <vi-tag variant=\"neutral\" appearance=\"outline\">Neutral</vi-tag>\n          <vi-tag variant=\"primary\" appearance=\"outline\">Primary</vi-tag>\n          <vi-tag variant=\"success\" appearance=\"outline\">Success</vi-tag>\n          <vi-tag variant=\"warning\" appearance=\"outline\">Warning</vi-tag>\n          <vi-tag variant=\"danger\" appearance=\"outline\">Danger</vi-tag>\n          <vi-tag variant=\"info\" appearance=\"outline\">Info</vi-tag>\n          <vi-tag variant=\"contrast\" appearance=\"outline\">Contrast</vi-tag>\n        </div>\n      </div>\n\n      <div>\n        <h4 style=\"margin-bottom: 0.5rem; font-family: sans-serif;\">\n          Solid (High Contrast)\n        </h4>\n        <div style=\"display: flex; gap: 0.5rem; flex-wrap: wrap;\">\n          <vi-tag variant=\"neutral\" appearance=\"solid\">Neutral</vi-tag>\n          <vi-tag variant=\"primary\" appearance=\"solid\">Primary</vi-tag>\n          <vi-tag variant=\"success\" appearance=\"solid\">Success</vi-tag>\n          <vi-tag variant=\"warning\" appearance=\"solid\">Warning</vi-tag>\n          <vi-tag variant=\"danger\" appearance=\"solid\">Danger</vi-tag>\n          <vi-tag variant=\"info\" appearance=\"solid\">Info</vi-tag>\n          <vi-tag variant=\"contrast\" appearance=\"solid\">Contrast</vi-tag>\n        </div>\n      </div>\n    </div>\n  `\n}",
            ...Appearances.parameters?.docs?.source
        }
    }
};
Shapes.parameters = {
    ...Shapes.parameters,
    docs: {
        ...Shapes.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <div style=\"display: flex; flex-direction: column; gap: 1rem;\">\n      <div>\n        <h4 style=\"margin-bottom: 0.5rem; font-family: sans-serif;\">\n          Standard Rounded (4px)\n        </h4>\n        <div style=\"display: flex; gap: 0.5rem;\">\n          <vi-tag variant=\"primary\">Filter: Baseline</vi-tag>\n          <vi-tag variant=\"success\" removable>Site 101</vi-tag>\n          <vi-tag variant=\"warning\" dot>Query Pending</vi-tag>\n        </div>\n      </div>\n      <div>\n        <h4 style=\"margin-bottom: 0.5rem; font-family: sans-serif;\">\n          Pill Shape (9999px)\n        </h4>\n        <div style=\"display: flex; gap: 0.5rem;\">\n          <vi-tag pill variant=\"primary\">Filter: Baseline</vi-tag>\n          <vi-tag pill variant=\"success\" removable>Site 101</vi-tag>\n          <vi-tag pill variant=\"warning\" dot>Query Pending</vi-tag>\n        </div>\n      </div>\n    </div>\n  `\n}",
            ...Shapes.parameters?.docs?.source
        }
    }
};
Sizes.parameters = {
    ...Sizes.parameters,
    docs: {
        ...Sizes.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <div style=\"display: flex; align-items: center; gap: 0.75rem;\">\n      <vi-tag size=\"xs\" variant=\"primary\" dot removable>XS (16px)</vi-tag>\n      <vi-tag size=\"sm\" variant=\"primary\" dot removable>Small (20px)</vi-tag>\n      <vi-tag size=\"md\" variant=\"primary\" dot removable>Medium (24px)</vi-tag>\n      <vi-tag size=\"lg\" variant=\"primary\" dot removable>Large (28px)</vi-tag>\n    </div>\n  `\n}",
            ...Sizes.parameters?.docs?.source
        }
    }
};
StatusDots.parameters = {
    ...StatusDots.parameters,
    docs: {
        ...StatusDots.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <div style=\"display: flex; gap: 0.5rem; flex-wrap: wrap;\">\n      <vi-tag dot variant=\"success\" appearance=\"subtle\">Online</vi-tag>\n      <vi-tag dot variant=\"warning\" appearance=\"subtle\">Sync Pending</vi-tag>\n      <vi-tag dot variant=\"danger\" appearance=\"subtle\">Offline Error</vi-tag>\n      <vi-tag dot variant=\"info\" appearance=\"subtle\">Processing</vi-tag>\n    </div>\n  `\n}",
            ...StatusDots.parameters?.docs?.source
        }
    }
};
SelectableFilterChips.parameters = {
    ...SelectableFilterChips.parameters,
    docs: {
        ...SelectableFilterChips.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <div style=\"display: flex; gap: 0.5rem; flex-wrap: wrap;\">\n      <vi-tag selectable selected pill variant=\"primary\">All Sites</vi-tag>\n      <vi-tag selectable pill variant=\"neutral\">Screening</vi-tag>\n      <vi-tag selectable pill variant=\"neutral\">Enrolled</vi-tag>\n      <vi-tag selectable pill variant=\"neutral\">Completed</vi-tag>\n      <vi-tag selectable pill variant=\"neutral\">Discontinued</vi-tag>\n    </div>\n  `\n}",
            ...SelectableFilterChips.parameters?.docs?.source
        }
    }
};
WithIconsAndAvatars.parameters = {
    ...WithIconsAndAvatars.parameters,
    docs: {
        ...WithIconsAndAvatars.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <div style=\"display: flex; gap: 0.75rem; flex-wrap: wrap;\">\n      <vi-tag variant=\"primary\" removable>\n        <vi-icon slot=\"icon\" name=\"user\" size=\"12\"></vi-icon>\n        Dr. Smith (Investigator)\n      </vi-tag>\n      <vi-tag variant=\"neutral\" .count=${14} pill> Open Queries </vi-tag>\n      <vi-tag variant=\"info\" removable .count=${3}>\n        Protocol Amendments\n      </vi-tag>\n    </div>\n  `\n}",
            ...WithIconsAndAvatars.parameters?.docs?.source
        }
    }
};
CustomSizingAndStyles.parameters = {
    ...CustomSizingAndStyles.parameters,
    docs: {
        ...CustomSizingAndStyles.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <style>\n      .tag-hero-xl {\n        --vi-tag-height: 36px;\n        --vi-tag-padding-x: 16px;\n        --vi-tag-border-radius: 8px;\n        --vi-tag-font-size: 15px;\n        --vi-tag-gap: 10px;\n        --vi-tag-avatar-size: 22px;\n        --vi-tag-icon-size: 20px;\n        --vi-tag-remove-size: 24px;\n      }\n      .tag-edc-compact {\n        --vi-tag-height: 16px;\n        --vi-tag-padding-x: 5px;\n        --vi-tag-font-size: 9px;\n        --vi-tag-border-radius: 3px;\n        --vi-tag-gap: 3px;\n        --vi-tag-remove-size: 10px;\n      }\n      .tag-custom-brand {\n        --vi-tag-primary-bg: #f0f9ff;\n        --vi-tag-primary-color: #0284c7;\n        --vi-tag-primary-border: #7dd3fc;\n      }\n    </style>\n    <div style=\"display: flex; flex-direction: column; gap: 1.25rem;\">\n      <div>\n        <div\n          style=\"font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 0.5rem;\"\n        >\n          1. Extra Large Hero Tag (--vi-tag-height: 36px)\n        </div>\n        <vi-tag\n          class=\"tag-hero-xl\"\n          variant=\"primary\"\n          dot\n          removable\n          .count=${42}\n        >\n          <vi-icon slot=\"icon\" name=\"user\" size=\"18\"></vi-icon>\n          Hero XL Tag\n        </vi-tag>\n      </div>\n\n      <div>\n        <div\n          style=\"font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 0.5rem;\"\n        >\n          2. Ultra-Compact Grid Tag (--vi-tag-height: 16px)\n        </div>\n        <vi-tag class=\"tag-edc-compact\" variant=\"info\" dot>\n          Compact EDC Tag\n        </vi-tag>\n      </div>\n\n      <div>\n        <div\n          style=\"font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 0.5rem;\"\n        >\n          3. Custom Branded Color Theme Tag (CSS Variable Overrides)\n        </div>\n        <vi-tag\n          class=\"tag-custom-brand\"\n          variant=\"primary\"\n          removable\n          pill\n          .count=${7}\n        >\n          Custom Sky Blue Tag\n        </vi-tag>\n      </div>\n    </div>\n  `\n}",
            ...CustomSizingAndStyles.parameters?.docs?.source
        }
    }
};
const __namedExportsOrder = ["Standard","Appearances","Shapes","Sizes","StatusDots","SelectableFilterChips","WithIconsAndAvatars","CustomSizingAndStyles"];

export { Appearances, CustomSizingAndStyles, SelectableFilterChips, Shapes, Sizes, Standard, StatusDots, WithIconsAndAvatars, __namedExportsOrder, meta as default };
