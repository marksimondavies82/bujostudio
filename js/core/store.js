import { hub } from './hub.js';

export const STORAGE_KEY = 'bujo_studio_v4_state';
const subscribers = new Set();

function getTodayISO() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function createDefaultState() {
    const today = getTodayISO();
    return {
        currentView: 'daily',
        selectedDate: today,
        searchQuery: '',
        filterMode: 'all',
        showFullDay: false,
        updatedAt: Date.now(),
        bullets: [],
        projects: [],
        routines: [],
        futureLogs: [],
        habits: [],
        moods: {},
        moments: [],
        joyJar: [],
        journalPin: '1234',
        journalUnlocked: false,
        journalEntries: [],
        films: [],
        books: [],
        collections: [],
        inboxItems: [],
        preferences: {
            theme: 'light',
            themePreset: 'topo',
            dayStartHour: 7,
            dayEndHour: 21,
            defaultFocusMinutes: 25,
            location: 'Nuneaton, UK',
        },
    };
}

let state = createDefaultState();

export const store = {
    getState() {
        return state;
    },

    load() {
        const fallback = createDefaultState();
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) {
                state = fallback;
                return state;
            }
            const parsed = JSON.parse(raw);
            state = {
                ...fallback,
                ...(parsed && typeof parsed === 'object' ? parsed : {}),
                preferences: {
                    ...fallback.preferences,
                    ...(parsed?.preferences && typeof parsed.preferences === 'object' ? parsed.preferences : {}),
                },
            };
        } catch {
            state = fallback;
        }
        return state;
    },

    save({ emit = true } = {}) {
        state.updatedAt = Date.now();
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch {}
        if (emit) hub.emit('store:saved', state);
    },

    update(mutator, { persist = true } = {}) {
        mutator(state);
        if (persist) {
            this.save();
        } else {
            subscribers.forEach((fn) => fn(state));
            hub.emit('store:change', state);
        }
        return state;
    },

    subscribe(fn) {
        subscribers.add(fn);
        return () => subscribers.delete(fn);
    },
};
