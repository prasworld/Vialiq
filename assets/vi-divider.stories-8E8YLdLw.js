import { b } from './iframe-BLHytgPf.js';
import './vi-divider-oFPKPpxu.js';
import './vi-button-CFiPce-U.js';
import './vi-icon-Do1uUdfc.js';
import { r as registerIcons } from './registry-CeXOZkT9.js';
import { s as saveIcon, f as fileTextIcon } from './save-DLPFi_QN.js';
import { l as lockIcon } from './lock-CCJyCMJ1.js';
import { t as triangleWarningIcon } from './triangle-warning-DChErXmA.js';
import './preload-helper-D5QYaGzd.js';
import './vi-element-BaAn6rgr.js';
import './state-BMBmzhZx.js';
import './class-map-Cuom2kcs.js';
import './directive-BKuZRRPO.js';
import './style-map-CSvhckfE.js';
import './focusable-mixin-DkKvOjpm.js';

registerIcons([
    saveIcon,
    fileTextIcon,
    lockIcon,
    triangleWarningIcon
]);
const meta = {
    title: 'Components/Divider',
    component: 'vi-divider',
    tags: [
        'autodocs'
    ],
    argTypes: {
        direction: {
            control: 'radio',
            options: [
                'horizontal',
                'vertical'
            ],
            description: 'Orientation direction of the separator'
        },
        textPlacement: {
            control: 'radio',
            options: [
                'left',
                'center',
                'right'
            ],
            description: 'Text placement along the divider rule'
        },
        textMargin: {
            control: 'text',
            description: 'Margin offset for left or right placement'
        },
        dashed: {
            control: 'boolean',
            description: 'Renders the separator stroke as dashed'
        },
        plain: {
            control: 'boolean',
            description: 'Renders embedded text with standard font weight and muted colour'
        }
    }
};
const Default = {
    render: ()=>b`
    <div style="max-width: 640px; font-family: sans-serif;">
      <p style="margin: 0; color: #4b5563;">
        Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed non risus.
        Suspendisse lectus tortor, dignissim sit amet, adipiscing nec, ultricies
        sed, dolor.
      </p>
      <vi-divider></vi-divider>
      <p style="margin: 0; color: #4b5563;">
        Cras elementum ultrices diam. Maecenas ligula massa, varius a, semper
        congue, euismod non, mi. Proin porttitor, orci nec nonummy molestie.
      </p>
    </div>
  `
};
const WithText = {
    render: ()=>b`
    <div style="max-width: 640px; font-family: sans-serif;">
      <p style="color: #4b5563; margin: 0 0 12px 0;">
        Clinical study protocol v3.2. Form sectioning examples below.
      </p>
      <vi-divider text-placement="center">Baseline Demographics</vi-divider>
      <p style="color: #4b5563; margin: 12px 0;">
        Patient age, sex at birth, informed consent verification date.
      </p>
      <vi-divider text-placement="left">Vital Signs</vi-divider>
      <p style="color: #4b5563; margin: 12px 0;">
        Systolic blood pressure, diastolic blood pressure, heart rate.
      </p>
      <vi-divider text-placement="right">Laboratory Panel</vi-divider>
      <p style="color: #4b5563; margin: 12px 0;">
        Serum creatinine, blood urea nitrogen, alanine aminotransferase.
      </p>
    </div>
  `
};
const CustomTextMargin = {
    render: ()=>b`
    <div style="max-width: 640px; font-family: sans-serif;">
      <vi-divider text-placement="left" text-margin="48px">
        Left Aligned (48px Margin)
      </vi-divider>
      <p style="color: #4b5563; margin: 12px 0;">
        Content beneath custom offset header.
      </p>
      <vi-divider text-placement="right" text-margin="64px">
        Right Aligned (64px Margin)
      </vi-divider>
    </div>
  `
};
const PlainText = {
    render: ()=>b`
    <div style="max-width: 640px; font-family: sans-serif;">
      <p style="color: #4b5563; margin: 0 0 12px 0;">
        Plain mode renders secondary, unbolded text for subtle divider notes.
      </p>
      <vi-divider plain text-placement="center">
        Audit trail synchronized 2 minutes ago
      </vi-divider>
      <vi-divider plain text-placement="left">
        Secondary form parameters
      </vi-divider>
    </div>
  `
};
const Dashed = {
    render: ()=>b`
    <div style="max-width: 640px; font-family: sans-serif;">
      <p style="color: #4b5563; margin: 0 0 12px 0;">
        Dashed line styles for optional or collapsible sections.
      </p>
      <vi-divider dashed></vi-divider>
      <vi-divider dashed text-placement="center">
        Optional Concomitant Medications
      </vi-divider>
      <vi-divider dashed text-placement="left">
        Conditional Adverse Event Questions
      </vi-divider>
    </div>
  `
};
const VerticalToolbar = {
    render: ()=>b`
    <div
      style="display: flex; align-items: center; gap: 8px; font-family: sans-serif;"
    >
      <vi-button size="sm">
        <vi-icon name="save" slot="prefix"></vi-icon>
        Save CRF
      </vi-button>
      <vi-divider direction="vertical"></vi-divider>
      <vi-button size="sm" variant="ghost">
        <vi-icon name="file-text" slot="prefix"></vi-icon>
        Audit Log
      </vi-button>
      <vi-divider direction="vertical"></vi-divider>
      <vi-button size="sm" variant="ghost">
        <vi-icon name="lock" slot="prefix"></vi-icon>
        Freeze Form
      </vi-button>
      <vi-divider direction="vertical"></vi-divider>
      <vi-button size="sm" variant="danger">
        <vi-icon name="triangle-warning" slot="prefix"></vi-icon>
        Report SAE
      </vi-button>
    </div>
  `
};
const VerticalInlineMetadata = {
    render: ()=>b`
    <div
      style="display: flex; align-items: center; font-family: sans-serif; font-size: 14px; color: #4b5563;"
    >
      <span>Subject: <strong style="color: #111827;">101-042</strong></span>
      <vi-divider direction="vertical"></vi-divider>
      <span>Site: <strong style="color: #111827;">SITE-BOSTON-01</strong></span>
      <vi-divider direction="vertical"></vi-divider>
      <span>Cohort: <strong style="color: #111827;">Arm A (10mg)</strong></span>
      <vi-divider direction="vertical"></vi-divider>
      <span>Status: <strong style="color: #059669;">Active</strong></span>
    </div>
  `
};
Default.parameters = {
    ...Default.parameters,
    docs: {
        ...Default.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <div style=\"max-width: 640px; font-family: sans-serif;\">\n      <p style=\"margin: 0; color: #4b5563;\">\n        Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed non risus.\n        Suspendisse lectus tortor, dignissim sit amet, adipiscing nec, ultricies\n        sed, dolor.\n      </p>\n      <vi-divider></vi-divider>\n      <p style=\"margin: 0; color: #4b5563;\">\n        Cras elementum ultrices diam. Maecenas ligula massa, varius a, semper\n        congue, euismod non, mi. Proin porttitor, orci nec nonummy molestie.\n      </p>\n    </div>\n  `\n}",
            ...Default.parameters?.docs?.source
        }
    }
};
WithText.parameters = {
    ...WithText.parameters,
    docs: {
        ...WithText.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <div style=\"max-width: 640px; font-family: sans-serif;\">\n      <p style=\"color: #4b5563; margin: 0 0 12px 0;\">\n        Clinical study protocol v3.2. Form sectioning examples below.\n      </p>\n      <vi-divider text-placement=\"center\">Baseline Demographics</vi-divider>\n      <p style=\"color: #4b5563; margin: 12px 0;\">\n        Patient age, sex at birth, informed consent verification date.\n      </p>\n      <vi-divider text-placement=\"left\">Vital Signs</vi-divider>\n      <p style=\"color: #4b5563; margin: 12px 0;\">\n        Systolic blood pressure, diastolic blood pressure, heart rate.\n      </p>\n      <vi-divider text-placement=\"right\">Laboratory Panel</vi-divider>\n      <p style=\"color: #4b5563; margin: 12px 0;\">\n        Serum creatinine, blood urea nitrogen, alanine aminotransferase.\n      </p>\n    </div>\n  `\n}",
            ...WithText.parameters?.docs?.source
        }
    }
};
CustomTextMargin.parameters = {
    ...CustomTextMargin.parameters,
    docs: {
        ...CustomTextMargin.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <div style=\"max-width: 640px; font-family: sans-serif;\">\n      <vi-divider text-placement=\"left\" text-margin=\"48px\">\n        Left Aligned (48px Margin)\n      </vi-divider>\n      <p style=\"color: #4b5563; margin: 12px 0;\">\n        Content beneath custom offset header.\n      </p>\n      <vi-divider text-placement=\"right\" text-margin=\"64px\">\n        Right Aligned (64px Margin)\n      </vi-divider>\n    </div>\n  `\n}",
            ...CustomTextMargin.parameters?.docs?.source
        }
    }
};
PlainText.parameters = {
    ...PlainText.parameters,
    docs: {
        ...PlainText.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <div style=\"max-width: 640px; font-family: sans-serif;\">\n      <p style=\"color: #4b5563; margin: 0 0 12px 0;\">\n        Plain mode renders secondary, unbolded text for subtle divider notes.\n      </p>\n      <vi-divider plain text-placement=\"center\">\n        Audit trail synchronized 2 minutes ago\n      </vi-divider>\n      <vi-divider plain text-placement=\"left\">\n        Secondary form parameters\n      </vi-divider>\n    </div>\n  `\n}",
            ...PlainText.parameters?.docs?.source
        }
    }
};
Dashed.parameters = {
    ...Dashed.parameters,
    docs: {
        ...Dashed.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <div style=\"max-width: 640px; font-family: sans-serif;\">\n      <p style=\"color: #4b5563; margin: 0 0 12px 0;\">\n        Dashed line styles for optional or collapsible sections.\n      </p>\n      <vi-divider dashed></vi-divider>\n      <vi-divider dashed text-placement=\"center\">\n        Optional Concomitant Medications\n      </vi-divider>\n      <vi-divider dashed text-placement=\"left\">\n        Conditional Adverse Event Questions\n      </vi-divider>\n    </div>\n  `\n}",
            ...Dashed.parameters?.docs?.source
        }
    }
};
VerticalToolbar.parameters = {
    ...VerticalToolbar.parameters,
    docs: {
        ...VerticalToolbar.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <div\n      style=\"display: flex; align-items: center; gap: 8px; font-family: sans-serif;\"\n    >\n      <vi-button size=\"sm\">\n        <vi-icon name=\"save\" slot=\"prefix\"></vi-icon>\n        Save CRF\n      </vi-button>\n      <vi-divider direction=\"vertical\"></vi-divider>\n      <vi-button size=\"sm\" variant=\"ghost\">\n        <vi-icon name=\"file-text\" slot=\"prefix\"></vi-icon>\n        Audit Log\n      </vi-button>\n      <vi-divider direction=\"vertical\"></vi-divider>\n      <vi-button size=\"sm\" variant=\"ghost\">\n        <vi-icon name=\"lock\" slot=\"prefix\"></vi-icon>\n        Freeze Form\n      </vi-button>\n      <vi-divider direction=\"vertical\"></vi-divider>\n      <vi-button size=\"sm\" variant=\"danger\">\n        <vi-icon name=\"triangle-warning\" slot=\"prefix\"></vi-icon>\n        Report SAE\n      </vi-button>\n    </div>\n  `\n}",
            ...VerticalToolbar.parameters?.docs?.source
        }
    }
};
VerticalInlineMetadata.parameters = {
    ...VerticalInlineMetadata.parameters,
    docs: {
        ...VerticalInlineMetadata.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <div\n      style=\"display: flex; align-items: center; font-family: sans-serif; font-size: 14px; color: #4b5563;\"\n    >\n      <span>Subject: <strong style=\"color: #111827;\">101-042</strong></span>\n      <vi-divider direction=\"vertical\"></vi-divider>\n      <span>Site: <strong style=\"color: #111827;\">SITE-BOSTON-01</strong></span>\n      <vi-divider direction=\"vertical\"></vi-divider>\n      <span>Cohort: <strong style=\"color: #111827;\">Arm A (10mg)</strong></span>\n      <vi-divider direction=\"vertical\"></vi-divider>\n      <span>Status: <strong style=\"color: #059669;\">Active</strong></span>\n    </div>\n  `\n}",
            ...VerticalInlineMetadata.parameters?.docs?.source
        }
    }
};
const __namedExportsOrder = ["Default","WithText","CustomTextMargin","PlainText","Dashed","VerticalToolbar","VerticalInlineMetadata"];

export { CustomTextMargin, Dashed, Default, PlainText, VerticalInlineMetadata, VerticalToolbar, WithText, __namedExportsOrder, meta as default };
