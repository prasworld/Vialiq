import {
  colorSchemeDark,
  colorSchemeLight,
  themeAlpine,
  themeMaterial,
  type Theme,
  type ThemeDefaultParams,
} from 'ag-grid-community';
import type {
  ViDataGridColorScheme,
  ViDataGridDensity,
  ViDataGridThemePreset,
} from './types.js';

export interface ViDataGridThemeOptions {
  density?: ViDataGridDensity;
  preset?: ViDataGridThemePreset;
  colorScheme?: ViDataGridColorScheme;
}

interface DensityMetrics {
  rowHeight: number;
  headerHeight: number;
  cellHorizontalPadding: number;
}

interface PresetMetrics {
  borderRadius: number;
  headerFontWeight: number;
}

const DENSITY_METRICS: Record<ViDataGridDensity, DensityMetrics> = {
  compact: {
    rowHeight: 34,
    headerHeight: 34,
    cellHorizontalPadding: 10,
  },
  default: {
    rowHeight: 44,
    headerHeight: 40,
    cellHorizontalPadding: 14,
  },
  comfortable: {
    rowHeight: 56,
    headerHeight: 46,
    cellHorizontalPadding: 16,
  },
};

const PRESET_METRICS: Record<ViDataGridThemePreset, PresetMetrics> = {
  alpine: {
    borderRadius: 3,
    headerFontWeight: 700,
  },
  material: {
    borderRadius: 0,
    headerFontWeight: 600,
  },
};

const SHARED_TYPOGRAPHY_PARAMS: Partial<ThemeDefaultParams> = {
  fontFamily:
    "var(--vi-font-family-base, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif)",
  fontSize: 13,
  dataFontSize: 14,
  headerFontSize: 12,
  wrapperBorder: false,
  wrapperBorderRadius: 0,
};

const themeCache = new Map<string, Theme>();

/**
 * Returns a cached AG Grid `Theme` (`themeAlpine` or `themeMaterial`) configured
 * with structural density and preset metrics. Colors and surface tokens are
 * inherited directly via AG Grid's `--ag-*` CSS custom properties declared by
 * `@vialiq/flux-ui` on `:root`, `[data-theme="light"]`, and `[data-theme="dark"]`.
 */
export function createVialiqGridTheme(
  optionsOrDensity: ViDataGridThemeOptions | ViDataGridDensity = 'default',
): Theme {
  const options: ViDataGridThemeOptions =
    typeof optionsOrDensity === 'string'
      ? { density: optionsOrDensity }
      : optionsOrDensity;

  const density: ViDataGridDensity = options.density ?? 'default';
  const preset: ViDataGridThemePreset = options.preset ?? 'alpine';
  const colorScheme: ViDataGridColorScheme = options.colorScheme ?? 'auto';

  const cacheKey = `${preset}:${density}:${colorScheme}`;
  const cached = themeCache.get(cacheKey);
  if (cached) return cached;

  const densityMetrics = DENSITY_METRICS[density] ?? DENSITY_METRICS.default;
  const presetMetrics = PRESET_METRICS[preset] ?? PRESET_METRICS.alpine;
  let baseTheme: Theme<ThemeDefaultParams> =
    preset === 'material' ? themeMaterial : themeAlpine;

  if (colorScheme === 'dark') {
    baseTheme = baseTheme.withPart(colorSchemeDark);
  } else if (colorScheme === 'light') {
    baseTheme = baseTheme.withPart(colorSchemeLight);
  }

  const theme = baseTheme.withParams({
    ...SHARED_TYPOGRAPHY_PARAMS,
    borderRadius: presetMetrics.borderRadius,
    headerFontWeight: presetMetrics.headerFontWeight,
    rowHeight: densityMetrics.rowHeight,
    headerHeight: densityMetrics.headerHeight,
    cellHorizontalPadding: densityMetrics.cellHorizontalPadding,
  });

  themeCache.set(cacheKey, theme);
  return theme;
}
