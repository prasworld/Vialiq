import { Theme } from 'ag-grid-community';
import { ViDataGridColorScheme, ViDataGridDensity, ViDataGridThemePreset } from './types.js';
export interface ViDataGridThemeOptions {
    density?: ViDataGridDensity;
    preset?: ViDataGridThemePreset;
    colorScheme?: ViDataGridColorScheme;
}
/**
 * Returns a cached AG Grid `Theme` (`themeAlpine` or `themeMaterial`) configured
 * with structural density and preset metrics. Colors and surface tokens are
 * inherited directly via AG Grid's `--ag-*` CSS custom properties declared by
 * `@vialiq/flux-ui` on `:root`, `[data-theme="light"]`, and `[data-theme="dark"]`.
 */
export declare function createVialiqGridTheme(optionsOrDensity?: ViDataGridThemeOptions | ViDataGridDensity): Theme;
//# sourceMappingURL=theme.d.ts.map