const listeners = new Map();

const ports = {
    nav: {
        go: () => {},
        current: () => 'daily',
    },
    toast: {
        show: () => {},
        undo: () => {},
        clearUndo: () => {},
    },
    timer: {
        start: () => {},
        stop: () => {},
    },
    modal: {
        open: () => {},
        close: () => {},
    },
    shell: {
        openTab: () => {},
        dismiss: () => {},
    },
};

export const hub = {
    ports,

    register(domain, impl) {
        ports[domain] = { ...(ports[domain] || {}), ...impl };
    },

    on(event, fn) {
        if (!listeners.has(event)) listeners.set(event, new Set());
        listeners.get(event).add(fn);
        return () => listeners.get(event)?.delete(fn);
    },

    emit(event, payload) {
        listeners.get(event)?.forEach((fn) => fn(payload));
    },
};
