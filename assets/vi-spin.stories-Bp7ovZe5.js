import { b } from './iframe-C3HjtcyI.js';
import { o } from './if-defined-Ccd4pZXG.js';
import './vi-spin-hrmeRhrB.js';
import './vi-alert-CCnS9-i1.js';
import './preload-helper-D5QYaGzd.js';
import './vi-element-CzcPxgZw.js';
import './state-DXXraPZc.js';
import './class-map-Bke171H_.js';
import './directive-BKuZRRPO.js';
import './style-map-B-M85-co.js';
import './vi-icon-D-ZWiPJI.js';
import './registry-CeXOZkT9.js';
import './vi-button-xYELqXo-.js';
import './focusable-mixin-DkKvOjpm.js';
import './check-circle-BQwul-8G.js';
import './info-Y8ZoRnm8.js';
import './lock-CCJyCMJ1.js';
import './triangle-warning-DChErXmA.js';
import './x-3JmBhc9n.js';

const meta = {
    title: 'Components/Spin',
    component: 'vi-spin',
    tags: [
        'autodocs'
    ],
    argTypes: {
        spinning: {
            control: 'boolean',
            description: 'Whether the spin is active'
        },
        variant: {
            control: 'select',
            options: [
                'arc',
                'dots'
            ],
            description: 'The visual variant of the spinner'
        },
        size: {
            control: 'select',
            options: [
                'sm',
                'md',
                'lg'
            ],
            description: 'The size of the spin'
        },
        percent: {
            control: 'number',
            description: 'Determinate progress percent (only applies to arc variant)'
        },
        fullscreen: {
            control: 'boolean',
            description: 'Whether the spin covers the entire screen'
        },
        tip: {
            control: 'text',
            description: 'Custom text to display underneath the spinner'
        },
        delay: {
            control: 'number',
            description: 'Delay in milliseconds before showing the spinner'
        }
    }
};
const Default = {
    args: {
        spinning: true
    },
    render: (args)=>b`
    <vi-spin
      ?spinning=${args.spinning}
      size=${o(args.size)}
      variant=${o(args.variant)}
      percent=${o(args.percent)}
      ?fullscreen=${args.fullscreen}
      tip=${o(args.tip)}
      delay=${o(args.delay)}
    ></vi-spin>
  `
};
const Sizes = {
    render: ()=>b`
    <div style="display: flex; gap: 24px; align-items: center;">
      <vi-spin size="sm"></vi-spin>
      <vi-spin size="md"></vi-spin>
      <vi-spin size="lg"></vi-spin>
    </div>
  `
};
const InsideContainer = {
    args: {
        spinning: true,
        tip: 'Loading...'
    },
    render: (args)=>b`
    <div style="width: 100%; max-width: 500px;">
      <vi-spin
        ?spinning=${args.spinning}
        size=${o(args.size)}
        tip=${o(args.tip)}
        delay=${o(args.delay)}
      >
        <vi-alert
          variant="info"
          title="Alert message title"
          message="Further details about the context of this alert. This is an example of spinning overlaying content."
        ></vi-alert>
      </vi-spin>

      <div style="margin-top: 24px; font-size: 14px;">
        <label>
          <input
            type="checkbox"
            ?checked=${args.spinning}
            @change=${(e)=>{
            const target = e.target;
            const spinEl = document.querySelector('vi-spin');
            if (spinEl) spinEl.spinning = target.checked;
        }}
          />
          Toggle Spinning
        </label>
      </div>
    </div>
  `
};
const CustomTip = {
    args: {
        spinning: true,
        tip: 'Preparing data...'
    },
    render: (args)=>b`
    <vi-spin
      ?spinning=${args.spinning}
      size=${o(args.size)}
      tip=${o(args.tip)}
    ></vi-spin>
  `
};
const Variants = {
    render: ()=>b`
    <div style="display: flex; gap: 24px; align-items: center;">
      <vi-spin variant="arc" tip="Arc"></vi-spin>
      <vi-spin variant="dots" tip="Dots"></vi-spin>
    </div>
  `
};
const CustomIndicator = {
    render: ()=>b`
    <vi-spin tip="Loading...">
      <div
        slot="indicator"
        style="font-size: 24px; animation: viSpinRotate 2s linear infinite; display: inline-block;"
      >
        🌀
      </div>
    </vi-spin>
  `
};
const DeterminateProgress = {
    render: ()=>b`
    <div style="display: flex; gap: 24px; align-items: center;">
      <vi-spin variant="arc" percent="25" tip="25%"></vi-spin>
      <vi-spin variant="arc" percent="50" tip="50%"></vi-spin>
      <vi-spin variant="arc" percent="75" tip="75%"></vi-spin>
      <vi-spin variant="arc" percent="100" tip="100%"></vi-spin>
    </div>
  `
};
const Fullscreen = {
    args: {
        fullscreen: true,
        tip: 'Loading full screen...'
    },
    render: (args)=>b`
    <div style="height: 200px; padding: 20px; border: 1px solid #ccc;">
      <p>This is a container.</p>
      <button
        @click=${()=>{
            const spin = document.createElement('vi-spin');
            spin.fullscreen = true;
            spin.tip = 'Loading full screen... closing in 3s';
            document.body.appendChild(spin);
            setTimeout(()=>spin.remove(), 3000);
        }}
      >
        Show Fullscreen Spinner
      </button>
      ${args.fullscreen ? b`
            <vi-spin ?fullscreen=${args.fullscreen} tip=${args.tip}></vi-spin>
          ` : ''}
    </div>
  `
};
const LottieAnimation = {
    render: ()=>{
        // Inject the Lottie Player script if it doesn't exist
        if (!document.querySelector('script[src*="lottie-player"]')) {
            const script = document.createElement('script');
            script.src = 'https://unpkg.com/@lottiefiles/lottie-player@latest/dist/lottie-player.js';
            document.head.appendChild(script);
        }
        return b`
      <vi-spin tip="Loading Lottie...">
        <!-- Replace 'src' with your own Lottie JSON URL -->
        <lottie-player
          slot="indicator"
          src="https://assets2.lottiefiles.com/packages/lf20_usmfx6bp.json"
          background="transparent"
          speed="1"
          style="width: 60px; height: 60px;"
          loop
          autoplay
        ></lottie-player>
      </vi-spin>
    `;
    }
};
Default.parameters = {
    ...Default.parameters,
    docs: {
        ...Default.parameters?.docs,
        source: {
            originalSource: "{\n  args: {\n    spinning: true\n  },\n  render: args => html`\n    <vi-spin\n      ?spinning=${args.spinning}\n      size=${ifDefined(args.size)}\n      variant=${ifDefined(args.variant)}\n      percent=${ifDefined(args.percent)}\n      ?fullscreen=${args.fullscreen}\n      tip=${ifDefined(args.tip)}\n      delay=${ifDefined(args.delay)}\n    ></vi-spin>\n  `\n}",
            ...Default.parameters?.docs?.source
        }
    }
};
Sizes.parameters = {
    ...Sizes.parameters,
    docs: {
        ...Sizes.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <div style=\"display: flex; gap: 24px; align-items: center;\">\n      <vi-spin size=\"sm\"></vi-spin>\n      <vi-spin size=\"md\"></vi-spin>\n      <vi-spin size=\"lg\"></vi-spin>\n    </div>\n  `\n}",
            ...Sizes.parameters?.docs?.source
        }
    }
};
InsideContainer.parameters = {
    ...InsideContainer.parameters,
    docs: {
        ...InsideContainer.parameters?.docs,
        source: {
            originalSource: "{\n  args: {\n    spinning: true,\n    tip: 'Loading...'\n  },\n  render: args => html`\n    <div style=\"width: 100%; max-width: 500px;\">\n      <vi-spin\n        ?spinning=${args.spinning}\n        size=${ifDefined(args.size)}\n        tip=${ifDefined(args.tip)}\n        delay=${ifDefined(args.delay)}\n      >\n        <vi-alert\n          variant=\"info\"\n          title=\"Alert message title\"\n          message=\"Further details about the context of this alert. This is an example of spinning overlaying content.\"\n        ></vi-alert>\n      </vi-spin>\n\n      <div style=\"margin-top: 24px; font-size: 14px;\">\n        <label>\n          <input\n            type=\"checkbox\"\n            ?checked=${args.spinning}\n            @change=${(e: Event) => {\n    const target = e.target as HTMLInputElement;\n    const spinEl = document.querySelector('vi-spin');\n    if (spinEl) spinEl.spinning = target.checked;\n  }}\n          />\n          Toggle Spinning\n        </label>\n      </div>\n    </div>\n  `\n}",
            ...InsideContainer.parameters?.docs?.source
        }
    }
};
CustomTip.parameters = {
    ...CustomTip.parameters,
    docs: {
        ...CustomTip.parameters?.docs,
        source: {
            originalSource: "{\n  args: {\n    spinning: true,\n    tip: 'Preparing data...'\n  },\n  render: args => html`\n    <vi-spin\n      ?spinning=${args.spinning}\n      size=${ifDefined(args.size)}\n      tip=${ifDefined(args.tip)}\n    ></vi-spin>\n  `\n}",
            ...CustomTip.parameters?.docs?.source
        }
    }
};
Variants.parameters = {
    ...Variants.parameters,
    docs: {
        ...Variants.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <div style=\"display: flex; gap: 24px; align-items: center;\">\n      <vi-spin variant=\"arc\" tip=\"Arc\"></vi-spin>\n      <vi-spin variant=\"dots\" tip=\"Dots\"></vi-spin>\n    </div>\n  `\n}",
            ...Variants.parameters?.docs?.source
        }
    }
};
CustomIndicator.parameters = {
    ...CustomIndicator.parameters,
    docs: {
        ...CustomIndicator.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <vi-spin tip=\"Loading...\">\n      <div\n        slot=\"indicator\"\n        style=\"font-size: 24px; animation: viSpinRotate 2s linear infinite; display: inline-block;\"\n      >\n        \uD83C\uDF00\n      </div>\n    </vi-spin>\n  `\n}",
            ...CustomIndicator.parameters?.docs?.source
        }
    }
};
DeterminateProgress.parameters = {
    ...DeterminateProgress.parameters,
    docs: {
        ...DeterminateProgress.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => html`\n    <div style=\"display: flex; gap: 24px; align-items: center;\">\n      <vi-spin variant=\"arc\" percent=\"25\" tip=\"25%\"></vi-spin>\n      <vi-spin variant=\"arc\" percent=\"50\" tip=\"50%\"></vi-spin>\n      <vi-spin variant=\"arc\" percent=\"75\" tip=\"75%\"></vi-spin>\n      <vi-spin variant=\"arc\" percent=\"100\" tip=\"100%\"></vi-spin>\n    </div>\n  `\n}",
            ...DeterminateProgress.parameters?.docs?.source
        }
    }
};
Fullscreen.parameters = {
    ...Fullscreen.parameters,
    docs: {
        ...Fullscreen.parameters?.docs,
        source: {
            originalSource: "{\n  args: {\n    fullscreen: true,\n    tip: 'Loading full screen...'\n  },\n  render: args => html`\n    <div style=\"height: 200px; padding: 20px; border: 1px solid #ccc;\">\n      <p>This is a container.</p>\n      <button\n        @click=${() => {\n    const spin = document.createElement('vi-spin');\n    spin.fullscreen = true;\n    spin.tip = 'Loading full screen... closing in 3s';\n    document.body.appendChild(spin);\n    setTimeout(() => spin.remove(), 3000);\n  }}\n      >\n        Show Fullscreen Spinner\n      </button>\n      ${args.fullscreen ? html`\n            <vi-spin ?fullscreen=${args.fullscreen} tip=${args.tip}></vi-spin>\n          ` : ''}\n    </div>\n  `\n}",
            ...Fullscreen.parameters?.docs?.source
        }
    }
};
LottieAnimation.parameters = {
    ...LottieAnimation.parameters,
    docs: {
        ...LottieAnimation.parameters?.docs,
        source: {
            originalSource: "{\n  render: () => {\n    // Inject the Lottie Player script if it doesn't exist\n    if (!document.querySelector('script[src*=\"lottie-player\"]')) {\n      const script = document.createElement('script');\n      script.src = 'https://unpkg.com/@lottiefiles/lottie-player@latest/dist/lottie-player.js';\n      document.head.appendChild(script);\n    }\n    return html`\n      <vi-spin tip=\"Loading Lottie...\">\n        <!-- Replace 'src' with your own Lottie JSON URL -->\n        <lottie-player\n          slot=\"indicator\"\n          src=\"https://assets2.lottiefiles.com/packages/lf20_usmfx6bp.json\"\n          background=\"transparent\"\n          speed=\"1\"\n          style=\"width: 60px; height: 60px;\"\n          loop\n          autoplay\n        ></lottie-player>\n      </vi-spin>\n    `;\n  }\n}",
            ...LottieAnimation.parameters?.docs?.source
        }
    }
};
const __namedExportsOrder = ["Default","Sizes","InsideContainer","CustomTip","Variants","CustomIndicator","DeterminateProgress","Fullscreen","LottieAnimation"];

export { CustomIndicator, CustomTip, Default, DeterminateProgress, Fullscreen, InsideContainer, LottieAnimation, Sizes, Variants, __namedExportsOrder, meta as default };
