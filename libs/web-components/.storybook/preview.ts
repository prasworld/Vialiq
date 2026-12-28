import type { Preview } from '@storybook/web-components';
// Load the workspace source flux-ui global stylesheet so the story canvas
// gets CSS custom properties (colour / spacing tokens), the CSS reset, and
// the default-applied typography rules — without needing a build/publish step.
import '@vialiq/flux-ui/styles/_index.scss';

const preview: Preview = {
  globalTypes: {
    theme: {
      name: 'Theme',
      description: 'Global Flux UI color theme',
      defaultValue: 'light',
      toolbar: {
        icon: 'circlehollow',
        items: [
          { value: 'light', icon: 'sun', title: 'Light Mode' },
          { value: 'dark', icon: 'moon', title: 'Dark Mode (Flux UI)' },
        ],
        dynamicTitle: true,
      },
    },
  },
  decorators: [
    (story, context) => {
      const theme = (context.globals['theme'] as 'light' | 'dark') ?? 'light';
      document.documentElement.setAttribute('data-theme', theme);
      document.body.style.background =
        theme === 'dark' ? 'var(--vi-layer-01, #212121)' : 'transparent';
      document.body.style.color =
        theme === 'dark' ? 'var(--vi-text-primary, #f5f5f5)' : 'inherit';
      return story();
    },
  ],
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
      },
    },
    layout: 'centered',
  },
};

export default preview;
