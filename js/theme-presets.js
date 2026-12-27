const PRESET_KEY = 'bujo_theme_preset_v1';
const DARK_KEY = 'bujo_dark_theme_v1';

export const THEME_PRESETS = [
    { id: 'alabaster', label: 'Alabaster', swatch: '#F6F5F2', accent: '#E11D48' },
    { id: 'sky-frost', label: 'Sky Frost', swatch: '#F0F5FA', accent: '#0284C7' },
    { id: 'sand-linen', label: 'Sand Linen', swatch: '#F5EFE6', accent: '#D97706' },
    { id: 'sage', label: 'Sage', swatch: '#EEF3EE', accent: '#059669' },
    { id: 'high-contrast', label: 'High Contrast', swatch: '#FFFFFF', accent: '#09090B' },
    { id: 'aurora', label: 'Aurora Drift', swatch: '#090E1A', accent: '#4BA5FF' },
];

export function readThemeSettings() {
    let preset = 'alabaster';
    let dark = false;
    try {
        preset = localStorage.getItem(PRESET_KEY) || 'alabaster';
        dark = localStorage.getItem(DARK_KEY) === 'true';
    } catch {}
    if (!THEME_PRESETS.some((p) => p.id === preset)) preset = 'alabaster';
    return { preset, dark };
}

export function applyThemeSettings({ preset, dark } = readThemeSettings()) {
    const root = document.documentElement;
    const validPreset = THEME_PRESETS.some((p) => p.id === preset) ? preset : 'alabaster';
    root.dataset.themePreset = validPreset;
    root.classList.toggle('dark-theme', Boolean(dark));
    try {
        localStorage.setItem(PRESET_KEY, validPreset);
        localStorage.setItem(DARK_KEY, String(Boolean(dark)));
    } catch {}
    window.dispatchEvent(new CustomEvent('bujo:theme-change', { detail: { preset: validPreset, dark: Boolean(dark) } }));
}

window.BuJoTheme = {
    THEME_PRESETS,
    readThemeSettings,
    applyThemeSettings,
};
