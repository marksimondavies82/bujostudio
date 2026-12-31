import { hub } from './hub.js';

const PRESET_KEY = 'bujo_theme_preset_v1';
const DARK_KEY = 'bujo_dark_theme_v1';
const LEGACY_THEME_KEY = 'bujo_studio_theme_v2';

export const THEME_PRESETS = [
    { id: 'topo', label: 'Topographic', swatch: '#effcf6', accent: '#0284c7', defaultDark: false },
    { id: 'dotgrid', label: 'Dot Grid', swatch: '#f7f8fa', accent: '#0f172a', defaultDark: false },
    { id: 'cloud-mesh', label: 'Cloud Mesh', swatch: '#eef2ff', accent: '#6366f1', defaultDark: false },
    { id: 'warm-paper', label: 'Warm Paper', swatch: '#f6efe4', accent: '#b45309', defaultDark: false },
    { id: 'dusk', label: 'Nocturne Dusk', swatch: '#0b1120', accent: '#8b5cf6', defaultDark: true },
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
    return LEGACY_PRESET_MAP[raw] || DEFAULT_PRESET;
}

export function readThemeSettings() {
    let preset = DEFAULT_PRESET;
    let dark = false;
    try {
        preset = normalizeThemePreset(localStorage.getItem(PRESET_KEY));
        const savedDark = localStorage.getItem(DARK_KEY);
        if (savedDark !== null) {
            dark = savedDark === 'true';
        } else {
            dark = localStorage.getItem(LEGACY_THEME_KEY) === 'dark';
        }
    } catch {}
    if (preset === 'dusk') dark = true;
    return { preset, dark };
}

export function applyThemeSettings({ preset, dark } = readThemeSettings()) {
    const validPreset = normalizeThemePreset(preset);
    const meta = THEME_PRESETS.find((p) => p.id === validPreset) || THEME_PRESETS[0];
    const isDark = meta.defaultDark ? true : Boolean(dark);

    const root = document.documentElement;
    root.dataset.themePreset = validPreset;
    root.setAttribute('data-theme', isDark ? 'dark' : 'light');
    root.classList.toggle('dark-theme', isDark);

    try {
        localStorage.setItem(PRESET_KEY, validPreset);
        localStorage.setItem(DARK_KEY, String(isDark));
        localStorage.setItem(LEGACY_THEME_KEY, isDark ? 'dark' : 'light');
    } catch {}

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', isDark ? '#0b1120' : meta.swatch);

    const detail = { preset: validPreset, dark: isDark };
    window.dispatchEvent(new CustomEvent('bujo:theme-change', { detail }));
    hub.emit('theme:change', detail);
}

export function setDarkMode(dark) {
    const { preset } = readThemeSettings();
    applyThemeSettings({ preset: dark ? preset : (preset === 'dusk' ? DEFAULT_PRESET : preset), dark });
}
