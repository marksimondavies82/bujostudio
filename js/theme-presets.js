const PRESET_KEY = 'bujo_theme_preset_v1';
const DARK_KEY = 'bujo_dark_theme_v1';

export const THEME_PRESETS = [
    { id: 'aurora', label: 'Aurora Mesh', swatch: '#c7d2fe', accent: '#6366f1' },
    { id: 'dotgrid', label: 'Dot-Grid Mist', swatch: '#f8fafc', accent: '#0f172a' },
    { id: 'topo', label: 'Topographic', swatch: '#6ee7b7', accent: '#0284c7' },
    { id: 'dusk', label: 'Nocturne Dusk', swatch: '#0b1120', accent: '#8b5cf6' },
];

const DEFAULT_PRESET = 'aurora';

export function readThemeSettings() {
    let preset = DEFAULT_PRESET;
    let dark = false;
    try {
        preset = localStorage.getItem(PRESET_KEY) || DEFAULT_PRESET;
        dark = localStorage.getItem(DARK_KEY) === 'true';
    } catch {}
    if (!THEME_PRESETS.some((p) => p.id === preset)) preset = DEFAULT_PRESET;
    return { preset, dark };
}

export function applyThemeSettings({ preset, dark } = readThemeSettings()) {
    const root = document.documentElement;
    const validPreset = THEME_PRESETS.some((p) => p.id === preset) ? preset : DEFAULT_PRESET;
    const isDark = validPreset === 'dusk' ? true : Boolean(dark);

    root.dataset.themePreset = validPreset;
    root.classList.toggle('dark-theme', isDark);
    try {
        localStorage.setItem(PRESET_KEY, validPreset);
        localStorage.setItem(DARK_KEY, String(isDark));
    } catch {}
    window.dispatchEvent(new CustomEvent('bujo:theme-change', { detail: { preset: validPreset, dark: isDark } }));
}

window.BuJoTheme = {
    THEME_PRESETS,
    readThemeSettings,
    applyThemeSettings,
};
