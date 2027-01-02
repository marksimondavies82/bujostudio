import { edgeDock } from '../js/edge-side-dock.js';
import { createMigrationActions } from '../js/migration-actions.js';

const STORAGE_KEY = 'bujo_daily_log_v2';
const RETENTION_DAYS = 730; // Rolling 2-year active window
const DAY_MS = 24 * 60 * 60 * 1000;

function logicalDateKey(offsetDays = 0) {
    const d = new Date(Date.now() + offsetDays * DAY_MS);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

function parseDateKey(key) {
    const [y, m, d] = String(key || '').split('-').map(Number);
    if (!y || !m || !d) return new Date();
    return new Date(y, m - 1, d);
}

function addDaysToDateKey(key, deltaDays) {
    const dt = parseDateKey(key);
    dt.setDate(dt.getDate() + Number(deltaDays || 0));
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

function diffDays(dateKeyA, dateKeyB) {
    const a = parseDateKey(dateKeyA);
    const b = parseDateKey(dateKeyB);
    const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
    const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
    return Math.round((utcA - utcB) / DAY_MS);
}

function formatSpreadDateHeading(dateKey) {
    const dt = parseDateKey(dateKey);
    return dt.toLocaleDateString('en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
    });
}

function normalizeTitleKey(title = '') {
    return String(title || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function createEmptyDayBucket(dateKey) {
    return {
        dateKey,
        tasks: [],
        routineBlocks: [],
        acknowledgedIds: [],
        timelineHistory: null,
        rolledOverAt: null,
    };
}

function createEmptyRollupStore() {
    return {
        version: 1,
        years: {},        // { "2025": { tasksCompleted, tasksCarried, eventsLogged, notesLogged, totalScheduledMin, hourHist } }
        priors: {},       // { [titleKey]: { n, doneCount, sumStartMin, pairedCounts } }
        exportedYears: {}, // { "2025": isoTimestamp }
    };
}

function defaultState() {
    const today = logicalDateKey();
    return {
        activeDate: today,
        lastLogicalDate: today,
        activeCol: 0,
        tasks: [],
        pausedTasks: [],
        routines: [],
        routineBlocks: [],
        acknowledgedIds: [],
        days: {
            [today]: createEmptyDayBucket(today),
        },
        telemetryRollup: createEmptyRollupStore(),
        pausedOpen: false,
        filterType: 'all',
        searchQuery: '',
    };
}

export function mount(el, ctx = {}) {
    const { hub, store, dock, onStateChange } = ctx;
    const todayKey = logicalDateKey();

    let state = loadState();
    state.activeDate = state.activeDate || todayKey;
    state.days = state.days && typeof state.days === 'object' ? state.days : {};
    state.telemetryRollup = normalizeRollupStore(state.telemetryRollup);

    ensureDayBucket(state.activeDate);
    syncActiveDayFromBucket();
    normalizePausedPool(state);

    if (state.lastLogicalDate && state.lastLogicalDate !== todayKey) {
        runRolloverThrough(todayKey);
    } else {
        state.lastLogicalDate = todayKey;
    }

    pruneExpiredHistory(todayKey);
    saveState();

    const migrationActions = createMigrationActions({
        getActiveDate: () => state.activeDate,
        ensureDayBucket,
        addDaysToDateKey,
    });

    let dragState = null;
    let morphTimer = null;
    let pausedPopoverEl = null;
    let rescheduleModalEl = null;
    let unmounted = false;

    const q = (sel) => el.querySelector(sel);

    function loadState() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                return { ...defaultState(), ...parsed };
            }
        } catch {
            // Fall through to default state
        }
        const fromStore = store?.getState?.();
        if (fromStore && typeof fromStore === 'object') {
            return { ...defaultState(), ...fromStore };
        }
        return defaultState();
    }

    function normalizeRollupStore(raw) {
        const base = createEmptyRollupStore();
        if (!raw || typeof raw !== 'object') return base;
        return {
            version: 1,
            years: raw.years && typeof raw.years === 'object' ? raw.years : {},
            priors: raw.priors && typeof raw.priors === 'object' ? raw.priors : {},
            exportedYears: raw.exportedYears && typeof raw.exportedYears === 'object' ? raw.exportedYears : {},
        };
    }

    function ensureDayBucket(dateKey) {
        const key = dateKey || logicalDateKey();
        if (!state.days[key]) {
            state.days[key] = createEmptyDayBucket(key);
        }
        const b = state.days[key];
        b.tasks = Array.isArray(b.tasks) ? b.tasks : [];
        b.routineBlocks = Array.isArray(b.routineBlocks) ? b.routineBlocks : [];
        b.acknowledgedIds = Array.isArray(b.acknowledgedIds) ? b.acknowledgedIds : [];
        return b;
    }

    function syncActiveDayFromBucket() {
        const bucket = ensureDayBucket(state.activeDate);
        state.tasks = bucket.tasks;
        state.routineBlocks = bucket.routineBlocks;
        state.acknowledgedIds = bucket.acknowledgedIds;
    }

    function normalizePausedPool(targetState) {
        const byId = new Map();
        const addPaused = (item) => {
            if (!item || !item.id) return;
            byId.set(item.id, {
                ...item,
                status: 'paused',
                scheduledStart: null,
                pausedAt: item.pausedAt || Date.now(),
            });
        };

        if (Array.isArray(targetState.pausedTasks)) {
            targetState.pausedTasks.forEach(addPaused);
        }

        if (Array.isArray(targetState.tasks)) {
            targetState.tasks.forEach((t) => {
                if (t?.status === 'paused') addPaused(t);
            });
            targetState.tasks = targetState.tasks.filter((t) => t?.status !== 'paused');
        }

        if (targetState.days && typeof targetState.days === 'object') {
            for (const bucket of Object.values(targetState.days)) {
                if (!Array.isArray(bucket?.tasks)) continue;
                bucket.tasks.forEach((t) => {
                    if (t?.status === 'paused') addPaused(t);
                });
                bucket.tasks = bucket.tasks.filter((t) => t?.status !== 'paused');
            }
        }

        targetState.pausedTasks = Array.from(byId.values());
    }

    function saveState() {
        if (state.activeDate) {
            const bucket = ensureDayBucket(state.activeDate);
            bucket.tasks = Array.isArray(state.tasks) ? state.tasks : [];
            bucket.routineBlocks = Array.isArray(state.routineBlocks) ? state.routineBlocks : [];
            bucket.acknowledgedIds = Array.isArray(state.acknowledgedIds) ? state.acknowledgedIds : [];
        }
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (err) {
            if (err?.name === 'QuotaExceededError') {
                pruneExpiredHistory(logicalDateKey(), 180);
                try {
                    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
                } catch {
                    // Ignore secondary quota failure
                }
            }
        }
        onStateChange?.(state);
    }

    function isPastDay(dateKey) {
        return diffDays(dateKey, logicalDateKey()) < 0;
    }

    function captureTimelineSnapshot(dateKey, bucket, source = 'rollover') {
        const tasks = Array.isArray(bucket.tasks) ? bucket.tasks : [];
        const blocks = Array.isArray(bucket.routineBlocks) ? bucket.routineBlocks : [];
        const rawEntries = [];

        for (const t of tasks) {
            if (t.type === 'note' && t.scheduledStart == null) continue;
            const startMin = Number.isFinite(t.scheduledStart) ? t.scheduledStart : null;
            rawEntries.push({
                id: `th_${dateKey.replace(/-/g, '')}_${t.id}`,
                entryId: t.id,
                presetId: t.presetId || null,
                titleKey: normalizeTitleKey(t.title),
                type: t.type || 'task',
                startMin,
                durMin: Number(t.durationMin || t.duration || 30),
                outcome: t.type === 'event' ? 'event' : (t.status === 'done' ? 'done' : 'unfinished'),
                carriedDays: Number(t.carriedDays || 0),
                pairedIds: [],
            });
        }

        for (const rb of blocks) {
            const startMin = Number.isFinite(rb.startMin) ? rb.startMin : null;
            rawEntries.push({
                id: `th_${dateKey.replace(/-/g, '')}_${rb.id}`,
                entryId: rb.id,
                presetId: rb.routineId || null,
                titleKey: normalizeTitleKey(rb.title || 'Routine'),
                type: 'routine',
                startMin,
                durMin: Number(rb.durationMin || 30),
                outcome: 'routine',
                carriedDays: 0,
                pairedIds: [],
            });
        }

        // Compute lightweight pairing within +/-30 minutes for timed entries
        for (let i = 0; i < rawEntries.length; i++) {
            const a = rawEntries[i];
            if (a.startMin == null) continue;
            const paired = [];
            for (let j = 0; j < rawEntries.length; j++) {
                if (i === j) continue;
                const b = rawEntries[j];
                if (b.startMin == null) continue;
                if (Math.abs(a.startMin - b.startMin) <= 30) {
                    paired.push(b.entryId);
                }
            }
            a.pairedIds = paired.slice(0, 8);
        }

        bucket.timelineHistory = {
            version: 1,
            capturedAt: new Date().toISOString(),
            source,
            entries: rawEntries.slice(0, 40),
        };
    }

    function rollupDayBucket(dateKey, bucket) {
        const rollup = normalizeRollupStore(state.telemetryRollup);
        const year = String(dateKey || '').slice(0, 4) || 'unknown';
        const yr = rollup.years[year] || {
            tasksCompleted: 0,
            tasksCarried: 0,
            eventsLogged: 0,
            notesLogged: 0,
            totalScheduledMin: 0,
            hourHist: new Array(24).fill(0),
        };

        const tasks = Array.isArray(bucket?.tasks) ? bucket.tasks : [];
        for (const t of tasks) {
            if (t.type === 'event') yr.eventsLogged += 1;
            else if (t.type === 'note') yr.notesLogged += 1;
            else if (t.status === 'done') yr.tasksCompleted += 1;
            if (Number(t.carriedDays) > 0) yr.tasksCarried += 1;
        }

        const histEntries = bucket?.timelineHistory?.entries || [];
        for (const entry of histEntries) {
            const dur = Number(entry.durMin || 0);
            if (Number.isFinite(entry.startMin)) {
                yr.totalScheduledMin += dur;
                const hour = Math.max(0, Math.min(23, Math.floor(entry.startMin / 60)));
                yr.hourHist[hour] = (yr.hourHist[hour] || 0) + 1;

                if (entry.titleKey) {
                    const prior = rollup.priors[entry.titleKey] || {
                        n: 0,
                        doneCount: 0,
                        sumStartMin: 0,
                        pairedCounts: {},
                    };
                    prior.n += 1;
                    if (entry.outcome === 'done') prior.doneCount += 1;
                    prior.sumStartMin += entry.startMin;

                    for (const pid of (entry.pairedIds || [])) {
                        prior.pairedCounts[pid] = (prior.pairedCounts[pid] || 0) + 1;
                    }
                    rollup.priors[entry.titleKey] = prior;
                }
            }
        }

        rollup.years[year] = yr;
        state.telemetryRollup = rollup;
    }

    function pruneExpiredHistory(referenceDateKey, maxAgeDays = RETENTION_DAYS) {
        const keys = Object.keys(state.days || {}).sort();
        for (const key of keys) {
            if (diffDays(referenceDateKey, key) > maxAgeDays) {
                rollupDayBucket(key, state.days[key]);
                delete state.days[key];
            }
        }
    }

    function runRolloverThrough(targetTodayKey) {
        const startKey = state.lastLogicalDate || targetTodayKey;
        const span = Math.min(diffDays(targetTodayKey, startKey), 60);
        if (span <= 0) {
            state.lastLogicalDate = targetTodayKey;
            return;
        }

        for (let step = 0; step < span; step++) {
            const dayKey = addDaysToDateKey(startKey, step);
            const nextKey = addDaysToDateKey(dayKey, 1);
            const bucket = ensureDayBucket(dayKey);
            const nextBucket = ensureDayBucket(nextKey);

            captureTimelineSnapshot(dayKey, bucket, 'rollover');

            const carryForward = [];
            const remaining = [];

            for (const item of bucket.tasks) {
                const isTask = (item.type || 'task') === 'task';
                const isOpen = item.status !== 'done' && item.status !== 'paused';

                if (isTask && isOpen) {
                    // Unfinished tasks drop active time-block on past days and carry forward
                    carryForward.push({
                        ...item,
                        scheduledStart: null,
                        carriedDays: Number(item.carriedDays || 0) + 1,
                    });
                } else {
                    // Events, notes, and completed tasks stay on their original day
                    // Normalize unfinished event/note/completed view without mutating history
                    remaining.push(item);
                }
            }

            bucket.tasks = remaining;
            bucket.rolledOverAt = new Date().toISOString();

            const existingIds = new Set(nextBucket.tasks.map((x) => x.id));
            const mergedCarry = carryForward.filter((x) => !existingIds.has(x.id));
            nextBucket.tasks = [...mergedCarry, ...nextBucket.tasks];
        }

        state.lastLogicalDate = targetTodayKey;
        syncActiveDayFromBucket();
    }

    function snapshotState(dateKey = state.activeDate) {
        const bucket = ensureDayBucket(dateKey);
        return JSON.stringify({
            dateKey,
            tasks: bucket.tasks,
            pausedTasks: state.pausedTasks,
            routines: state.routines,
            routineBlocks: bucket.routineBlocks,
            acknowledgedIds: bucket.acknowledgedIds,
        });
    }

    function pushUndo(label, sourceDateKey = state.activeDate) {
        const snap = snapshotState(sourceDateKey);
        const toastLabel = sourceDateKey !== state.activeDate
            ? `${label} (${formatSpreadDateHeading(sourceDateKey)})`
            : label;
        dock?.showUndo?.(toastLabel, () => restoreSnapshot(snap, sourceDateKey), 4000);
    }

    function restoreSnapshot(snap, sourceDateKey = state.activeDate) {
        clearMorphTimer();
        const restored = JSON.parse(snap);
        const targetKey = sourceDateKey || restored.dateKey || state.activeDate;
        const bucket = ensureDayBucket(targetKey);

        bucket.tasks = Array.isArray(restored.tasks) ? restored.tasks : [];
        bucket.routineBlocks = Array.isArray(restored.routineBlocks) ? restored.routineBlocks : [];
        bucket.acknowledgedIds = Array.isArray(restored.acknowledgedIds) ? restored.acknowledgedIds : [];

        if (Array.isArray(restored.pausedTasks)) {
            state.pausedTasks = restored.pausedTasks;
        }
        if (Array.isArray(restored.routines)) {
            state.routines = restored.routines;
        }

        normalizePausedPool(state);
        if (state.activeDate === targetKey) {
            syncActiveDayFromBucket();
        }

        saveState();
        render();
    }

    function clearMorphTimer() {
        if (morphTimer) {
            clearTimeout(morphTimer);
            morphTimer = null;
        }
    }

    function switchToDate(nextDateKey) {
        if (!nextDateKey || nextDateKey === state.activeDate) return;
        saveState();
        state.activeDate = nextDateKey;
        ensureDayBucket(nextDateKey);
        syncActiveDayFromBucket();
        normalizePausedPool(state);
        saveState();
        render();
    }

    function mergeTasksIntoDate(targetDateKey, incomingTasks) {
        const targetBucket = ensureDayBucket(targetDateKey);
        const existingMap = new Map((targetBucket.tasks || []).map((t) => [t.id, t]));
        for (const t of incomingTasks) {
            existingMap.set(t.id, {
                ...t,
                scheduledStart: null,
                migratedFrom: state.activeDate,
                migratedAt: new Date().toISOString(),
            });
        }
        targetBucket.tasks = Array.from(existingMap.values());
    }

    function migrateTaskIdsToDate(taskIds, targetDateKey, labelPrefix = 'Migrated') {
        const sourceKey = state.activeDate;
        const idSet = new Set(taskIds);
        const moving = state.tasks.filter((t) => idSet.has(t.id));
        if (!moving.length) return;

        pushUndo(`${labelPrefix} to ${formatSpreadDateHeading(targetDateKey)}`, sourceKey);

        state.tasks = state.tasks.filter((t) => !idSet.has(t.id));
        mergeTasksIntoDate(targetDateKey, moving);

        if (state.activeDate === targetDateKey) {
            syncActiveDayFromBucket();
        }
        saveState();
        render();
    }

    function openRescheduleCalendar(taskIds) {
        if (!taskIds.length) return;
        closeRescheduleCalendar();

        const wrap = document.createElement('div');
        wrap.className = 'esd-reschedule-backdrop';
        wrap.innerHTML = `
            <div class="esd-reschedule-card" role="dialog" aria-label="Reschedule task">
                <div class="esd-reschedule-title">Reschedule to date</div>
                <input type="date" class="esd-reschedule-input" value="${addDaysToDateKey(state.activeDate, 2)}" />
                <div class="esd-reschedule-actions">
                    <button type="button" data-action="cancel">Cancel</button>
                    <button type="button" data-action="confirm">Move</button>
                </div>
            </div>
        `;
        document.body.appendChild(wrap);
        rescheduleModalEl = wrap;

        const input = wrap.querySelector('.esd-reschedule-input');
        wrap.querySelector('[data-action="cancel"]')?.addEventListener('click', closeRescheduleCalendar);
        wrap.querySelector('[data-action="confirm"]')?.addEventListener('click', () => {
            const picked = input?.value;
            closeRescheduleCalendar();
            if (picked) {
                migrateTaskIdsToDate(taskIds, picked, 'Rescheduled');
            }
        });
    }

    function closeRescheduleCalendar() {
        rescheduleModalEl?.remove();
        rescheduleModalEl = null;
    }

    function pauseTaskIds(taskIds) {
        const sourceKey = state.activeDate;
        const idSet = new Set(taskIds);
        const targets = state.tasks.filter((t) => idSet.has(t.id));
        if (!targets.length) return;

        pushUndo(`Paused ${targets.length === 1 ? `"${targets[0].title}"` : `${targets.length} tasks`}`, sourceKey);

        const now = Date.now();
        const poolMap = new Map((state.pausedTasks || []).map((t) => [t.id, t]));
        for (const t of targets) {
            poolMap.set(t.id, {
                ...t,
                status: 'paused',
                scheduledStart: null,
                pausedAt: now,
            });
        }
        state.pausedTasks = Array.from(poolMap.values());
        state.tasks = state.tasks.filter((t) => !idSet.has(t.id));

        saveState();
        render();
    }

    function unpauseTaskById(taskId) {
        const targetKey = state.activeDate;
        const pool = Array.isArray(state.pausedTasks) ? [...state.pausedTasks] : [];
        const idx = pool.findIndex((x) => x.id === taskId);
        const task = idx >= 0 ? pool[idx] : null;
        if (!task) return;

        pushUndo(`Unpaused "${task.title}" into ${formatSpreadDateHeading(targetKey)}`, targetKey);

        pool.splice(idx, 1);
        state.pausedTasks = pool;

        const restored = {
            ...task,
            status: 'open',
            scheduledStart: null,
        };
        delete restored.pausedAt;
        delete restored.pausedUntil;

        const bucket = ensureDayBucket(targetKey);
        bucket.tasks = [restored, ...(bucket.tasks || []).filter((x) => x.id !== taskId)];
        syncActiveDayFromBucket();

        state.pausedOpen = true;
        saveState();
        render();
    }

    function deleteTaskIds(taskIds) {
        const sourceKey = state.activeDate;
        const idSet = new Set(taskIds);
        const targets = state.tasks.filter((t) => idSet.has(t.id));
        if (!targets.length) return;

        pushUndo(`Deleted ${targets.length === 1 ? `"${targets[0].title}"` : `${targets.length} tasks`}`, sourceKey);
        state.tasks = state.tasks.filter((t) => !idSet.has(t.id));
        saveState();
        render();
    }

    function getDockItems() {
        return [
            { id: 'pause', label: 'Pause', icon: 'pause' },
            { id: 'migrate-tomorrow', label: 'Migrate to Tomorrow', icon: 'arrow-right' },
            { id: 'migrate-week', label: 'Migrate one week', icon: 'calendar-plus' },
            { id: 'reschedule', label: 'Reschedule', icon: 'calendar' },
            { id: 'delete', label: 'Delete', icon: 'trash' },
        ];
    }

    function computeCompletionStats(items) {
        const actionableTasks = items.filter((t) => (t.type || 'task') === 'task');
        const total = actionableTasks.length;
        const done = actionableTasks.filter((t) => t.status === 'done').length;
        const eventsCount = items.filter((t) => t.type === 'event').length;
        const notesCount = items.filter((t) => t.type === 'note').length;
        return { total, done, eventsCount, notesCount };
    }

    function render() {
        if (unmounted) return;
        const readOnlyPast = isPastDay(state.activeDate);
        const paused = Array.isArray(state.pausedTasks) ? state.pausedTasks : [];
        const openTasks = state.tasks.filter((t) => t.status !== 'done');
        const stats = computeCompletionStats(state.tasks);

        el.innerHTML = `
            <div class="dl-shell ${readOnlyPast ? 'is-past-day' : ''}" data-date="${state.activeDate}">
                <header class="dl-header">
                    <div class="dl-nav">
                        <button type="button" class="dl-prev-day" aria-label="Previous day">‹</button>
                        <h2 class="dl-heading">${formatSpreadDateHeading(state.activeDate)}</h2>
                        <button type="button" class="dl-next-day" aria-label="Next day">›</button>
                        <button type="button" class="dl-today-btn">Today</button>
                    </div>
                    <div class="dl-meta">
                        <span class="dl-stats">${stats.done}/${stats.total} tasks · ${stats.eventsCount} events · ${stats.notesCount} notes</span>
                        <button type="button" class="dl-paused-pill">Paused · ${paused.length}</button>
                    </div>
                </header>
                <div class="dl-columns">
                    <section class="dl-col" data-col="0">
                        <ul class="dl-task-list">
                            ${openTasks.map((t) => `
                                <li class="dl-task-row" data-task-id="${t.id}" data-type="${t.type || 'task'}">
                                    <button type="button" class="dl-drag-handle" aria-label="Drag task">⋮⋮</button>
                                    <span class="dl-task-title">${escapeHtml(t.title)}</span>
                                    ${t.carriedDays ? `<span class="dl-carry-badge">+${t.carriedDays}d</span>` : ''}
                                </li>
                            `).join('')}
                        </ul>
                    </section>
                    <section class="dl-col dl-timeline-col" data-col="1">
                        <div class="dl-timeline-list">
                            ${state.tasks
                                .filter((t) => Number.isFinite(t.scheduledStart) && (!readOnlyPast || t.type === 'event' || t.status === 'done'))
                                .map((t) => `
                                    <div class="dl-block ${readOnlyPast ? 'is-static' : ''}" data-task-id="${t.id}">
                                        <span>${escapeHtml(t.title)}</span>
                                    </div>
                                `).join('')}
                        </div>
                    </section>
                </div>
            </div>
        `;

        bindEvents();
        renderPausedPopover(paused);
    }

    function renderPausedPopover(paused) {
        if (!pausedPopoverEl) {
            pausedPopoverEl = document.createElement('div');
            pausedPopoverEl.className = 'dl-paused-popover';
            document.body.appendChild(pausedPopoverEl);
        }
        pausedPopoverEl.hidden = !state.pausedOpen;
        if (!state.pausedOpen) return;

        pausedPopoverEl.innerHTML = `
            <div class="dl-paused-header">
                <span>Paused Pool (All Dates)</span>
                <button type="button" class="dl-paused-close">×</button>
            </div>
            <div class="dl-paused-list">
                ${paused.length ? paused.map((t) => `
                    <div class="dl-paused-item" data-id="${t.id}">
                        <span>${escapeHtml(t.title)}</span>
                        <button type="button" class="dl-unpause-btn" data-unpause-id="${t.id}">Unpause to ${formatSpreadDateHeading(state.activeDate)}</button>
                    </div>
                `).join('') : '<div class="dl-paused-empty">No paused tasks</div>'}
            </div>
        `;

        pausedPopoverEl.querySelector('.dl-paused-close')?.addEventListener('click', () => {
            state.pausedOpen = false;
            renderPausedPopover(state.pausedTasks);
        });
        pausedPopoverEl.querySelectorAll('[data-unpause-id]').forEach((btn) => {
            btn.addEventListener('click', () => unpauseTaskById(btn.dataset.unpause-id));
        });
    }

    function bindEvents() {
        q('.dl-prev-day')?.addEventListener('click', () => switchToDate(addDaysToDateKey(state.activeDate, -1)));
        q('.dl-next-day')?.addEventListener('click', () => switchToDate(addDaysToDateKey(state.activeDate, 1)));
        q('.dl-today-btn')?.addEventListener('click', () => switchToDate(logicalDateKey()));
        q('.dl-paused-pill')?.addEventListener('click', () => {
            state.pausedOpen = !state.pausedOpen;
            renderPausedPopover(state.pausedTasks);
        });

        el.querySelectorAll('.dl-drag-handle').forEach((handle) => {
            handle.addEventListener('pointerdown', (e) => {
                const row = handle.closest('.dl-task-row');
                const taskId = row?.dataset?.taskId;
                if (!taskId) return;
                e.preventDefault();
                handle.setPointerCapture?.(e.pointerId);
                beginDrag(taskId, e.clientX, e.clientY);
            });
        });
    }

    function beginDrag(taskId, clientX, clientY) {
        dragState = { taskIds: [taskId], sourceCol: 0, startX: clientX, startY: clientY };
        q('.dl-shell')?.classList.add('is-dragging');
        document.body.classList.add('is-dragging');

        edgeDock.setContext({
            items: getDockItems(),
            onSelect: (action) => handleDockAction(action, dragState?.taskIds || [taskId]),
        });
    }

    function handleDockAction(action, taskIds) {
        if (!action || !taskIds?.length) return;
        if (action.id === 'pause') {
            pauseTaskIds(taskIds);
        } else if (action.id === 'delete') {
            deleteTaskIds(taskIds);
        } else if (action.id === 'migrate-tomorrow') {
            migrateTaskIdsToDate(taskIds, addDaysToDateKey(state.activeDate, 1), 'Migrated');
        } else if (action.id === 'migrate-week') {
            migrateTaskIdsToDate(taskIds, addDaysToDateKey(state.activeDate, 7), 'Migrated');
        } else if (action.id === 'reschedule') {
            openRescheduleCalendar(taskIds);
        } else {
            migrationActions?.handle?.(action.id, taskIds);
        }
    }

    function onPointerMove(e) {
        if (!dragState) return;
        const canMigrateLeft = dragState.sourceCol === 0 && state.activeCol === 0;
        edgeDock.updateDrag({
            clientX: e.clientX,
            clientY: e.clientY,
            canMigrateLeft,
            count: dragState.taskIds.length,
        });
    }

    function onPointerUp(e) {
        if (!dragState) return;
        try {
            edgeDock.finishDrag({ clientX: e.clientX, clientY: e.clientY });
        } finally {
            dragState = null;
            q('.dl-shell')?.classList.remove('is-dragging');
            document.body.classList.remove('is-dragging');
        }
    }

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    const offRoute = hub?.on?.('route:change', () => {
        edgeDock.cancel?.();
        closeRescheduleCalendar();
    });

    render();

    return () => {
        unmounted = true;
        clearMorphTimer();
        closeRescheduleCalendar();
        pausedPopoverEl?.remove();
        pausedPopoverEl = null;
        offRoute?.();
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
        document.body.classList.remove('is-dragging');
        edgeDock.cancel?.();
    };
}

export function exportYearBackup(state, year) {
    const targetYear = String(year);
    const days = {};
    for (const [key, bucket] of Object.entries(state?.days || {})) {
        if (key.startsWith(`${targetYear}-`)) {
            days[key] = bucket;
        }
    }
    return {
        schemaVersion: 1,
        year: targetYear,
        exportedAt: new Date().toISOString(),
        days,
        pausedTasks: state?.pausedTasks || [],
        routines: state?.routines || [],
        telemetryYearSummary: state?.telemetryRollup?.years?.[targetYear] || null,
    };
}

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}
