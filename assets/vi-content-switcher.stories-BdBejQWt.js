import { b } from './iframe-C3HjtcyI.js';
import { o } from './if-defined-Ccd4pZXG.js';
import './vi-content-switcher-WY8R_Bta.js';
import './preload-helper-D5QYaGzd.js';
import './vi-element-CzcPxgZw.js';
import './state-DXXraPZc.js';

const meta = {
    title: 'Components/Content Switcher',
    component: 'vi-content-switcher',
    argTypes: {
        value: {
            control: 'text',
            description: 'The currently active item value'
        },
        size: {
            control: 'select',
            options: [
                'sm',
                'md',
                'lg'
            ],
            description: 'Visual size of the switcher'
        },
        disabled: {
            control: 'boolean',
            description: 'Disables all interactions'
        }
    },
    parameters: {
        actions: {
            handles: [
                'vi-content-switcher-change'
            ]
        }
    }
};
const Default = {
    args: {
        value: 'design',
        size: 'md',
        disabled: false
    },
    render: (args)=>b`
    <vi-content-switcher
      value=${o(args.value)}
      size=${o(args.size)}
      ?disabled=${args.disabled}
    >
      <vi-switcher-item value="design">Design</vi-switcher-item>
      <vi-switcher-item value="json">JSON</vi-switcher-item>
      <vi-switcher-item value="preview">Preview</vi-switcher-item>
    </vi-content-switcher>
  `
};
const Sizes = {
    render: ()=>b`
    <style>
      .layout-gap {
        display: flex;
        flex-direction: column;
        gap: 24px;
        align-items: flex-start;
      }
    </style>
    <div class="layout-gap">
      <vi-content-switcher value="code" size="sm">
        <vi-switcher-item value="code">Code</vi-switcher-item>
        <vi-switcher-item value="issues">Issues</vi-switcher-item>
        <vi-switcher-item value="pulls">Pull Requests</vi-switcher-item>
      </vi-content-switcher>

      <vi-content-switcher value="code" size="md">
        <vi-switcher-item value="code">Code</vi-switcher-item>
        <vi-switcher-item value="issues">Issues</vi-switcher-item>
        <vi-switcher-item value="pulls">Pull Requests</vi-switcher-item>
      </vi-content-switcher>

      <vi-content-switcher value="code" size="lg">
        <vi-switcher-item value="code">Code</vi-switcher-item>
        <vi-switcher-item value="issues">Issues</vi-switcher-item>
        <vi-switcher-item value="pulls">Pull Requests</vi-switcher-item>
      </vi-content-switcher>
    </div>
  `
};
const Disabled = {
    render: ()=>b`
    <style>
      .layout-gap {
        display: flex;
        flex-direction: column;
        gap: 24px;
        align-items: flex-start;
      }
    </style>
    <div class="layout-gap">
      <div>
        <p
          style="margin-top: 0; margin-bottom: 8px; font-family: sans-serif; font-size: 14px; color: #666;"
        >
          Fully disabled:
        </p>
        <vi-content-switcher value="monthly" disabled>
          <vi-switcher-item value="monthly">Monthly</vi-switcher-item>
          <vi-switcher-item value="annually">Annually</vi-switcher-item>
        </vi-content-switcher>
      </div>

      <div>
        <p
          style="margin-top: 0; margin-bottom: 8px; font-family: sans-serif; font-size: 14px; color: #666;"
        >
          Individual item disabled:
        </p>
        <vi-content-switcher value="monthly">
          <vi-switcher-item value="monthly">Monthly</vi-switcher-item>
          <vi-switcher-item value="annually" disabled
            >Annually (Unavailable)</vi-switcher-item
          >
        </vi-content-switcher>
      </div>
    </div>
  `
};
const PreventSwitching = {
    render: ()=>b`
    <div
      style="font-family: sans-serif; display: flex; flex-direction: column; gap: 16px; align-items: flex-start;"
    >
      <p style="margin: 0; font-size: 14px; color: #666; max-width: 400px;">
        This switcher intercepts the
        <code>vi-content-switcher-before-change</code> event and prevents
        switching to the <b>Pro</b> plan using
        <code>event.preventDefault()</code>. Try clicking it!
      </p>
      <vi-content-switcher
        value="basic"
        @vi-content-switcher-before-change=${(e)=>{
            if (e.detail.value === 'pro') {
                e.preventDefault();
                alert('Switching to Pro plan is not allowed in this demo!');
            }
        }}
      >
        <vi-switcher-item value="basic">Basic</vi-switcher-item>
        <vi-switcher-item value="pro">Pro</vi-switcher-item>
        <vi-switcher-item value="enterprise">Enterprise</vi-switcher-item>
      </vi-content-switcher>
    </div>
  `
};
const BlockLayout = {
    render: ()=>b`
    <div
      style="font-family: sans-serif; display: flex; flex-direction: column; gap: 16px;"
    >
      <p style="margin: 0; font-size: 14px; color: #666;">
        With the <code>block</code> attribute, the switcher stretches to 100% of
        its container's width, distributing the items evenly.
      </p>
      <div
        style="width: 500px; max-width: 100%; border: 1px dashed #ccc; padding: 16px; border-radius: 8px;"
      >
        <vi-content-switcher value="apple" block>
          <vi-switcher-item value="apple">Apple</vi-switcher-item>
          <vi-switcher-item value="orange">Orange</vi-switcher-item>
          <vi-switcher-item value="banana">Banana</vi-switcher-item>
        </vi-content-switcher>
      </div>
    </div>
  `
};
const FormIntegration = {
    render: ()=>b`
    <div
      style="font-family: sans-serif; display: flex; flex-direction: column; gap: 16px; align-items: flex-start;"
    >
      <p style="margin: 0; font-size: 14px; color: #666; max-width: 400px;">
        The switcher uses <code>ElementInternals</code> to seamlessly integrate
        with native HTML forms. It supports serialization via
        <code>FormData</code> and proper form resets.
      </p>
      <form
        style="padding: 16px; border: 1px solid #eee; border-radius: 8px; display: flex; flex-direction: column; gap: 16px; background: #f9fafb;"
        @submit=${(e)=>{
            e.preventDefault();
            const fd = new FormData(e.target);
            alert('Form Submitted!\\n\\nSelected Fruit: ' + fd.get('fruit'));
        }}
      >
        <div style="display: flex; flex-direction: column; gap: 8px;">
          <label style="font-size: 14px; font-weight: 500;"
            >Select your favorite fruit:</label
          >
          <vi-content-switcher name="fruit" value="apple">
            <vi-switcher-item value="apple">Apple</vi-switcher-item>
            <vi-switcher-item value="orange">Orange</vi-switcher-item>
            <vi-switcher-item value="banana">Banana</vi-switcher-item>
          </vi-content-switcher>
        </div>

        <div style="display: flex; gap: 8px;">
          <button
            type="submit"
            style="padding: 6px 12px; cursor: pointer; border: none; background: #0f62fe; color: white; border-radius: 4px;"
          >
            Submit
          </button>
          <button
            type="reset"
            style="padding: 6px 12px; cursor: pointer; border: 1px solid #ccc; background: white; border-radius: 4px;"
          >
            Reset Form
          </button>
        </div>
      </form>
    </div>
  `
};
const FormSections = {
    render: ()=>{
        // A quick local state manager for the story since we aren't using a framework
        let activeSection = 'personal';
        return b`
      <div
        style="font-family: sans-serif; display: flex; flex-direction: column; gap: 16px; align-items: flex-start;"
      >
        <p style="margin: 0; font-size: 14px; color: #666; max-width: 500px;">
          This form uses a switcher <i>without</i> a
          <code>name</code> attribute. It acts purely as a UI controller to
          toggle between form sections (Personal vs Billing) and does not
          pollute the form's submitted data.
        </p>

        <form
          id="multi-step-form"
          style="padding: 24px; border: 1px solid #eee; border-radius: 8px; display: flex; flex-direction: column; gap: 24px; background: #fff; width: 400px; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);"
          @submit=${(e)=>{
            e.preventDefault();
            const fd = new FormData(e.target);
            const data = Object.fromEntries(fd.entries());
            alert('Form Submitted!\\n\\nData: ' + JSON.stringify(data, null, 2));
        }}
        >
          <vi-content-switcher
            value="${activeSection}"
            block
            @vi-content-switcher-change=${(e)=>{
            activeSection = e.detail.value;
            const form = document.getElementById('multi-step-form');
            form?.querySelectorAll('.form-section').forEach((el)=>{
                el.style.display = el.id === 'section-' + activeSection ? 'flex' : 'none';
            });
        }}
          >
            <vi-switcher-item value="personal">Personal Info</vi-switcher-item>
            <vi-switcher-item value="billing">Billing Details</vi-switcher-item>
          </vi-content-switcher>

          <!-- Personal Info Section -->
          <div
            id="section-personal"
            class="form-section"
            style="display: flex; flex-direction: column; gap: 12px;"
          >
            <div style="display: flex; flex-direction: column; gap: 4px;">
              <label style="font-size: 14px;">Full Name</label>
              <input
                name="fullName"
                type="text"
                style="padding: 8px; border: 1px solid #ccc; border-radius: 4px;"
                required
              />
            </div>
            <div style="display: flex; flex-direction: column; gap: 4px;">
              <label style="font-size: 14px;">Email</label>
              <input
                name="email"
                type="email"
                style="padding: 8px; border: 1px solid #ccc; border-radius: 4px;"
                required
              />
            </div>
          </div>

          <!-- Billing Section -->
          <div
            id="section-billing"
            class="form-section"
            style="display: none; flex-direction: column; gap: 12px;"
          >
            <div style="display: flex; flex-direction: column; gap: 4px;">
              <label style="font-size: 14px;">Credit Card Number</label>
              <input
                name="card"
                type="text"
                placeholder="**** **** **** ****"
                style="padding: 8px; border: 1px solid #ccc; border-radius: 4px;"
              />
            </div>
          </div>

          <div style="display: flex; justify-content: flex-end;">
            <button
              type="submit"
              style="padding: 8px 16px; cursor: pointer; border: none; background: #0f62fe; color: white; border-radius: 4px; font-weight: bold;"
            >
              Complete Checkout
            </button>
          </div>
        </form>
      </div>
    `;
    }
};
const WithIcons = {
    render: ()=>b`
    <div
      style="display: flex; flex-direction: column; gap: 24px; font-family: sans-serif;"
    >
      <div>
        <p style="margin: 0 0 8px; font-size: 14px; color: #666;">
          Icon and Text:
        </p>
        <vi-content-switcher value="grid">
          <vi-switcher-item value="list">
            <svg slot="icon" viewBox="0 0 24 24">
              <path d="M4 6h16v2H4zm0 5h16v2H4zm0 5h16v2H4z" />
            </svg>
            List View
          </vi-switcher-item>
          <vi-switcher-item value="grid">
            <svg slot="icon" viewBox="0 0 24 24">
              <path d="M4 4h6v6H4zm8 0h6v6h-6zm-8 8h6v6H4zm8 0h6v6h-6z" />
            </svg>
            Grid View
          </vi-switcher-item>
        </vi-content-switcher>
      </div>
      <div>
        <p style="margin: 0 0 8px; font-size: 14px; color: #666;">Icon Only:</p>
        <vi-content-switcher value="light">
          <vi-switcher-item value="light" aria-label="Light mode">
            <svg slot="icon" viewBox="0 0 24 24">
              <path
                d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
              />
              <circle
                cx="12"
                cy="12"
                r="4"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              />
            </svg>
          </vi-switcher-item>
          <vi-switcher-item value="dark" aria-label="Dark mode">
            <svg slot="icon" viewBox="0 0 24 24">
              <path
                d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              />
            </svg>
          </vi-switcher-item>
          <vi-switcher-item value="system" aria-label="System mode">
            <svg slot="icon" viewBox="0 0 24 24">
              <rect
                x="2"
                y="3"
                width="20"
                height="14"
                rx="2"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              />
              <path
                d="M8 21h8m-4-4v4"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
              />
            </svg>
          </vi-switcher-item>
        </vi-content-switcher>
      </div>
    </div>
  `
};
Default.parameters = {
    ...Default.parameters,
    docs: {
        ...Default.parameters?.docs,
        source: {
            originalSource: "{\n  args: {\n    value: 'design',\n    size: 'md',\n    disabled: false\n  },\n  render: args => html`\n    <vi-content-switcher\n      value=${ifDefined(args.value)}\n      size=${ifDefined(args.size)}\n      ?disabled=${args.disabled}\n    >\n      <vi-switcher-item value=\"design\">Design</vi-switcher-item>\n      <vi-switcher-item value=\"json\">JSON</vi-switcher-item>\n      <vi-switcher-item value=\"preview\">Preview</vi-switcher-item>\n    </vi-content-switcher>\n  `\n}",
            ...Default.parameters?.docs?.source
        }
    }
};
Sizes.parameters = {
    ...Sizes.parameters,
    docs: {
        ...Sizes.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <style>\n      .layout-gap {\n        display: flex;\n        flex-direction: column;\n        gap: 24px;\n        align-items: flex-start;\n      }\n    </style>\n    <div class=\"layout-gap\">\n      <vi-content-switcher value=\"code\" size=\"sm\">\n        <vi-switcher-item value=\"code\">Code</vi-switcher-item>\n        <vi-switcher-item value=\"issues\">Issues</vi-switcher-item>\n        <vi-switcher-item value=\"pulls\">Pull Requests</vi-switcher-item>\n      </vi-content-switcher>\n\n      <vi-content-switcher value=\"code\" size=\"md\">\n        <vi-switcher-item value=\"code\">Code</vi-switcher-item>\n        <vi-switcher-item value=\"issues\">Issues</vi-switcher-item>\n        <vi-switcher-item value=\"pulls\">Pull Requests</vi-switcher-item>\n      </vi-content-switcher>\n\n      <vi-content-switcher value=\"code\" size=\"lg\">\n        <vi-switcher-item value=\"code\">Code</vi-switcher-item>\n        <vi-switcher-item value=\"issues\">Issues</vi-switcher-item>\n        <vi-switcher-item value=\"pulls\">Pull Requests</vi-switcher-item>\n      </vi-content-switcher>\n    </div>\n  `\n}",
            ...Sizes.parameters?.docs?.source
        }
    }
};
Disabled.parameters = {
    ...Disabled.parameters,
    docs: {
        ...Disabled.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <style>\n      .layout-gap {\n        display: flex;\n        flex-direction: column;\n        gap: 24px;\n        align-items: flex-start;\n      }\n    </style>\n    <div class=\"layout-gap\">\n      <div>\n        <p\n          style=\"margin-top: 0; margin-bottom: 8px; font-family: sans-serif; font-size: 14px; color: #666;\"\n        >\n          Fully disabled:\n        </p>\n        <vi-content-switcher value=\"monthly\" disabled>\n          <vi-switcher-item value=\"monthly\">Monthly</vi-switcher-item>\n          <vi-switcher-item value=\"annually\">Annually</vi-switcher-item>\n        </vi-content-switcher>\n      </div>\n\n      <div>\n        <p\n          style=\"margin-top: 0; margin-bottom: 8px; font-family: sans-serif; font-size: 14px; color: #666;\"\n        >\n          Individual item disabled:\n        </p>\n        <vi-content-switcher value=\"monthly\">\n          <vi-switcher-item value=\"monthly\">Monthly</vi-switcher-item>\n          <vi-switcher-item value=\"annually\" disabled\n            >Annually (Unavailable)</vi-switcher-item\n          >\n        </vi-content-switcher>\n      </div>\n    </div>\n  `\n}",
            ...Disabled.parameters?.docs?.source
        }
    }
};
PreventSwitching.parameters = {
    ...PreventSwitching.parameters,
    docs: {
        ...PreventSwitching.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <div\n      style=\"font-family: sans-serif; display: flex; flex-direction: column; gap: 16px; align-items: flex-start;\"\n    >\n      <p style=\"margin: 0; font-size: 14px; color: #666; max-width: 400px;\">\n        This switcher intercepts the\n        <code>vi-content-switcher-before-change</code> event and prevents\n        switching to the <b>Pro</b> plan using\n        <code>event.preventDefault()</code>. Try clicking it!\n      </p>\n      <vi-content-switcher\n        value=\"basic\"\n        @vi-content-switcher-before-change=${(e: CustomEvent) => {\n    if (e.detail.value === 'pro') {\n      e.preventDefault();\n      alert('Switching to Pro plan is not allowed in this demo!');\n    }\n  }}\n      >\n        <vi-switcher-item value=\"basic\">Basic</vi-switcher-item>\n        <vi-switcher-item value=\"pro\">Pro</vi-switcher-item>\n        <vi-switcher-item value=\"enterprise\">Enterprise</vi-switcher-item>\n      </vi-content-switcher>\n    </div>\n  `\n}",
            ...PreventSwitching.parameters?.docs?.source
        }
    }
};
BlockLayout.parameters = {
    ...BlockLayout.parameters,
    docs: {
        ...BlockLayout.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <div\n      style=\"font-family: sans-serif; display: flex; flex-direction: column; gap: 16px;\"\n    >\n      <p style=\"margin: 0; font-size: 14px; color: #666;\">\n        With the <code>block</code> attribute, the switcher stretches to 100% of\n        its container's width, distributing the items evenly.\n      </p>\n      <div\n        style=\"width: 500px; max-width: 100%; border: 1px dashed #ccc; padding: 16px; border-radius: 8px;\"\n      >\n        <vi-content-switcher value=\"apple\" block>\n          <vi-switcher-item value=\"apple\">Apple</vi-switcher-item>\n          <vi-switcher-item value=\"orange\">Orange</vi-switcher-item>\n          <vi-switcher-item value=\"banana\">Banana</vi-switcher-item>\n        </vi-content-switcher>\n      </div>\n    </div>\n  `\n}",
            ...BlockLayout.parameters?.docs?.source
        }
    }
};
FormIntegration.parameters = {
    ...FormIntegration.parameters,
    docs: {
        ...FormIntegration.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <div\n      style=\"font-family: sans-serif; display: flex; flex-direction: column; gap: 16px; align-items: flex-start;\"\n    >\n      <p style=\"margin: 0; font-size: 14px; color: #666; max-width: 400px;\">\n        The switcher uses <code>ElementInternals</code> to seamlessly integrate\n        with native HTML forms. It supports serialization via\n        <code>FormData</code> and proper form resets.\n      </p>\n      <form\n        style=\"padding: 16px; border: 1px solid #eee; border-radius: 8px; display: flex; flex-direction: column; gap: 16px; background: #f9fafb;\"\n        @submit=${(e: Event) => {\n    e.preventDefault();\n    const fd = new FormData(e.target as HTMLFormElement);\n    alert('Form Submitted!\\\\n\\\\nSelected Fruit: ' + fd.get('fruit'));\n  }}\n      >\n        <div style=\"display: flex; flex-direction: column; gap: 8px;\">\n          <label style=\"font-size: 14px; font-weight: 500;\"\n            >Select your favorite fruit:</label\n          >\n          <vi-content-switcher name=\"fruit\" value=\"apple\">\n            <vi-switcher-item value=\"apple\">Apple</vi-switcher-item>\n            <vi-switcher-item value=\"orange\">Orange</vi-switcher-item>\n            <vi-switcher-item value=\"banana\">Banana</vi-switcher-item>\n          </vi-content-switcher>\n        </div>\n\n        <div style=\"display: flex; gap: 8px;\">\n          <button\n            type=\"submit\"\n            style=\"padding: 6px 12px; cursor: pointer; border: none; background: #0f62fe; color: white; border-radius: 4px;\"\n          >\n            Submit\n          </button>\n          <button\n            type=\"reset\"\n            style=\"padding: 6px 12px; cursor: pointer; border: 1px solid #ccc; background: white; border-radius: 4px;\"\n          >\n            Reset Form\n          </button>\n        </div>\n      </form>\n    </div>\n  `\n}",
            ...FormIntegration.parameters?.docs?.source
        }
    }
};
FormSections.parameters = {
    ...FormSections.parameters,
    docs: {
        ...FormSections.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => {\n    // A quick local state manager for the story since we aren't using a framework\n    let activeSection = 'personal';\n    return html`\n      <div\n        style=\"font-family: sans-serif; display: flex; flex-direction: column; gap: 16px; align-items: flex-start;\"\n      >\n        <p style=\"margin: 0; font-size: 14px; color: #666; max-width: 500px;\">\n          This form uses a switcher <i>without</i> a\n          <code>name</code> attribute. It acts purely as a UI controller to\n          toggle between form sections (Personal vs Billing) and does not\n          pollute the form's submitted data.\n        </p>\n\n        <form\n          id=\"multi-step-form\"\n          style=\"padding: 24px; border: 1px solid #eee; border-radius: 8px; display: flex; flex-direction: column; gap: 24px; background: #fff; width: 400px; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);\"\n          @submit=${(e: Event) => {\n      e.preventDefault();\n      const fd = new FormData(e.target as HTMLFormElement);\n      const data = Object.fromEntries(fd.entries());\n      alert('Form Submitted!\\\\n\\\\nData: ' + JSON.stringify(data, null, 2));\n    }}\n        >\n          <vi-content-switcher\n            value=\"${activeSection}\"\n            block\n            @vi-content-switcher-change=${(e: CustomEvent) => {\n      activeSection = e.detail.value;\n      const form = document.getElementById('multi-step-form');\n      form?.querySelectorAll('.form-section').forEach(el => {\n        (el as HTMLElement).style.display = el.id === 'section-' + activeSection ? 'flex' : 'none';\n      });\n    }}\n          >\n            <vi-switcher-item value=\"personal\">Personal Info</vi-switcher-item>\n            <vi-switcher-item value=\"billing\">Billing Details</vi-switcher-item>\n          </vi-content-switcher>\n\n          <!-- Personal Info Section -->\n          <div\n            id=\"section-personal\"\n            class=\"form-section\"\n            style=\"display: flex; flex-direction: column; gap: 12px;\"\n          >\n            <div style=\"display: flex; flex-direction: column; gap: 4px;\">\n              <label style=\"font-size: 14px;\">Full Name</label>\n              <input\n                name=\"fullName\"\n                type=\"text\"\n                style=\"padding: 8px; border: 1px solid #ccc; border-radius: 4px;\"\n                required\n              />\n            </div>\n            <div style=\"display: flex; flex-direction: column; gap: 4px;\">\n              <label style=\"font-size: 14px;\">Email</label>\n              <input\n                name=\"email\"\n                type=\"email\"\n                style=\"padding: 8px; border: 1px solid #ccc; border-radius: 4px;\"\n                required\n              />\n            </div>\n          </div>\n\n          <!-- Billing Section -->\n          <div\n            id=\"section-billing\"\n            class=\"form-section\"\n            style=\"display: none; flex-direction: column; gap: 12px;\"\n          >\n            <div style=\"display: flex; flex-direction: column; gap: 4px;\">\n              <label style=\"font-size: 14px;\">Credit Card Number</label>\n              <input\n                name=\"card\"\n                type=\"text\"\n                placeholder=\"**** **** **** ****\"\n                style=\"padding: 8px; border: 1px solid #ccc; border-radius: 4px;\"\n              />\n            </div>\n          </div>\n\n          <div style=\"display: flex; justify-content: flex-end;\">\n            <button\n              type=\"submit\"\n              style=\"padding: 8px 16px; cursor: pointer; border: none; background: #0f62fe; color: white; border-radius: 4px; font-weight: bold;\"\n            >\n              Complete Checkout\n            </button>\n          </div>\n        </form>\n      </div>\n    `;\n  }\n}",
            ...FormSections.parameters?.docs?.source
        }
    }
};
WithIcons.parameters = {
    ...WithIcons.parameters,
    docs: {
        ...WithIcons.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <div\n      style=\"display: flex; flex-direction: column; gap: 24px; font-family: sans-serif;\"\n    >\n      <div>\n        <p style=\"margin: 0 0 8px; font-size: 14px; color: #666;\">\n          Icon and Text:\n        </p>\n        <vi-content-switcher value=\"grid\">\n          <vi-switcher-item value=\"list\">\n            <svg slot=\"icon\" viewBox=\"0 0 24 24\">\n              <path d=\"M4 6h16v2H4zm0 5h16v2H4zm0 5h16v2H4z\" />\n            </svg>\n            List View\n          </vi-switcher-item>\n          <vi-switcher-item value=\"grid\">\n            <svg slot=\"icon\" viewBox=\"0 0 24 24\">\n              <path d=\"M4 4h6v6H4zm8 0h6v6h-6zm-8 8h6v6H4zm8 0h6v6h-6z\" />\n            </svg>\n            Grid View\n          </vi-switcher-item>\n        </vi-content-switcher>\n      </div>\n      <div>\n        <p style=\"margin: 0 0 8px; font-size: 14px; color: #666;\">Icon Only:</p>\n        <vi-content-switcher value=\"light\">\n          <vi-switcher-item value=\"light\" aria-label=\"Light mode\">\n            <svg slot=\"icon\" viewBox=\"0 0 24 24\">\n              <path\n                d=\"M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41\"\n                fill=\"none\"\n                stroke=\"currentColor\"\n                stroke-width=\"2\"\n                stroke-linecap=\"round\"\n              />\n              <circle\n                cx=\"12\"\n                cy=\"12\"\n                r=\"4\"\n                fill=\"none\"\n                stroke=\"currentColor\"\n                stroke-width=\"2\"\n              />\n            </svg>\n          </vi-switcher-item>\n          <vi-switcher-item value=\"dark\" aria-label=\"Dark mode\">\n            <svg slot=\"icon\" viewBox=\"0 0 24 24\">\n              <path\n                d=\"M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z\"\n                fill=\"none\"\n                stroke=\"currentColor\"\n                stroke-width=\"2\"\n              />\n            </svg>\n          </vi-switcher-item>\n          <vi-switcher-item value=\"system\" aria-label=\"System mode\">\n            <svg slot=\"icon\" viewBox=\"0 0 24 24\">\n              <rect\n                x=\"2\"\n                y=\"3\"\n                width=\"20\"\n                height=\"14\"\n                rx=\"2\"\n                fill=\"none\"\n                stroke=\"currentColor\"\n                stroke-width=\"2\"\n              />\n              <path\n                d=\"M8 21h8m-4-4v4\"\n                stroke=\"currentColor\"\n                stroke-width=\"2\"\n                stroke-linecap=\"round\"\n              />\n            </svg>\n          </vi-switcher-item>\n        </vi-content-switcher>\n      </div>\n    </div>\n  `\n}",
            ...WithIcons.parameters?.docs?.source
        }
    }
};
const __namedExportsOrder = ["Default","Sizes","Disabled","PreventSwitching","BlockLayout","FormIntegration","FormSections","WithIcons"];

export { BlockLayout, Default, Disabled, FormIntegration, FormSections, PreventSwitching, Sizes, WithIcons, __namedExportsOrder, meta as default };
