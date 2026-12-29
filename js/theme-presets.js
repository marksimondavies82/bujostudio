const PRESET_KEY = 'bujo_theme_preset_v1';
const DARK_KEY = 'bujo_dark_theme_v1';

export const THEME_PRESETS = [
    { id: 'topo', label: 'Topographic', swatch: '#effcf6', accent: '#0284c7' },
    { id: 'dotgrid', label: 'Dot Grid', swatch: '#f7f8fa', accent: '#0f172a' },
    { id: 'cloud-mesh', label: 'Cloud Mesh', swatch: '#eef2ff', accent: '#6366f1' },
    { id: 'warm-paper', label: 'Warm Paper', swatch: '#f6efe4', accent: '#b45309' },
    { id: 'dusk', label: 'Nocturne Dusk', swatch: '#0b1120', accent: '#8b5cf6' },
];

export const DEFAULT_PRESET = 'topo';

const LEGACY_PRESET_MAP = {
    aurora: 'cloud-mesh',
    'sand-linen': 'warm-paper',
    alabaster: 'topo',
    'sky-frost': 'topo',
    sage: 'topo',
    'high-contrast': 'dotgrid',
};

export function normalizeThemePreset(preset) {
    if (!preset) return DEFAULT_PRESET;
    const raw = String(preset).trim();
    if (THEME_PRESETS.some((p) => p.id === raw)) return raw;
    if (LEGACY_PRESET_MAP[raw]) return LEGACY_PRESET_MAP[raw];
    return DEFAULT_PRESET;
}

export function readThemeSettings() {
    let preset = DEFAULT_PRESET;
    let dark = false;
    try {
        preset = normalizeThemePreset(localStorage.getItem(PRESET_KEY));
        dark = localStorage.getItem(DARK_KEY) === 'true';
    } catch {}
    if (preset === 'dusk') dark = true;
    return { preset, dark };
}

export function applyThemeSettings({ preset, dark } = readThemeSettings()) {
    const root = document.documentElement;
    const validPreset = normalizeThemePreset(preset);
    const isDark = validPreset === 'dusk' ? true : Boolean(dark);

    root.dataset.themePreset = validPreset;
    root.classList.toggle('dark-theme', isDark);

    try {
        localStorage.setItem(PRESET_KEY, validPreset);
        localStorage.setItem(DARK_KEY, String(isDark));
    } catch {}

    window.dispatchEvent(new CustomEvent('bujo:theme-change', {
        detail: { preset: validPreset, dark: isDark },
    }));
}

window.BuJoTheme = {
    THEME_PRESETS,
    DEFAULT_PRESET,
    normalizeThemePreset,
    readThemeSettings,
    applyThemeSettings,
};
