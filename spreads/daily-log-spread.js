import { createSpreadContainer, acquireSpreadScrollLock, BUJO_ICONS } from '../js/spread-shell.js';
import { createEdgeSideDock } from '../js/edge-side-dock.js';
import { splitMigrationActions } from '../js/migration-actions.js';
import { createDayArchSwitcher } from '../js/day-arch-switcher.js';

const STORAGE_KEY = 'bujo_daily_log_v1';
const PRESETS_STORAGE_KEY = 'bujo_daily_log_presets_v1';
const START_HOUR = 6;
const END_HOUR = 23;
const HOUR_PX = 64;
const SNAP_MIN = 30;
const ROLLOVER_HOUR = 3;
const EDGE_PX = 48;
const SCOOP_DWELL_MS = 600;
const SCOOP_SETTLE_MS = 200;
const SCOOP_MAX_SPEED_PX_PER_MS = 0.65;
const COL_DWELL_MS = 180;
const UNDO_MS = 3000;

const FOCUS_ICON_SVG = `
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="12" cy="13" r="8"/>
        <path d="M12 9v4l2.5 1.5"/>
        <path d="M9.5 2.5h5"/>
    </svg>
`;

const DEFAULT_PRESETS = [
    { id: 'p_handover', title: 'Morning handover briefing', type: 'task', durationMin: 30 },
    { id: 'p_stock', title: 'Date checks & rotation', type: 'task', durationMin: 60 },
    { id: 'p_waste', title: 'Markdowns & waste log', type: 'task', durationMin: 30 },
    { id: 'p_huddle', title: 'Team huddle', type: 'event', durationMin: 15 },
    { id: 'p_notes', title: 'Shift notes', type: 'note', durationMin: 15 },
];

let leftDwellTimer = null;

function logicalDateKey(dateObj = new Date()) {
    const d = new Date(dateObj.getTime());
    if (d.getHours() < ROLLOVER_HOUR) d.setDate(d.getDate() - 1);
    return d.toISOString().slice(0, 10);
}

function addDaysToDateKey(dateKey, deltaDays) {
    const [y, m, d] = String(dateKey).split('-').map(Number);
    const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + deltaDays));
    return dt.toISOString().slice(0, 10);
}

function formatSpreadDateHeading(dateKey) {
    const todayKey = logicalDateKey();
    if (dateKey === todayKey) return 'Today';
    if (dateKey === addDaysToDateKey(todayKey, 1)) return 'Tomorrow';
    if (dateKey === addDaysToDateKey(todayKey, -1)) return 'Yesterday';

    const [y, m, d] = String(dateKey).split('-').map(Number);
    const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
    return new Intl.DateTimeFormat('en-GB', {
        day: 'numeric',
        month: 'long',
        timeZone: 'UTC',
    }).format(dt);
}

function formatDuration(min) {
    if (min < 60) return `${min}m`;
    const h = Math.floor(min / 60);
    const m = min % 60;
    return m ? `${h}h ${m}m` : `${h}h`;
}

function minToTime(totalMin) {
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (ch) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
    }[ch]));
}

function normalizeEntryType(type) {
    if (type === 'event' || type === 'note' || type === 'routine') return type;
    return 'task';
}

function normalizeDateKey(key) {
    const match = String(key || '').trim().match(/^(\d{4}-\d{2}-\d{2})/);
    return match ? match[1] : '';
}

function buildDateIndicatorSets(source) {
    const taskDates = new Set();
    const eventDates = new Set();
    const days = source?.days || {};

    for (const [rawKey, dayData] of Object.entries(days)) {
        const dateKey = normalizeDateKey(rawKey);
        if (!dateKey) continue;
        const tasks = Array.isArray(dayData?.tasks) ? dayData.tasks : [];
        for (const item of tasks) {
            const type = normalizeEntryType(item?.type);
            if (type === 'task') taskDates.add(dateKey);
            if (type === 'event') eventDates.add(dateKey);
        }
    }

    const activeKey = normalizeDateKey(source?.activeDate);
    if (activeKey && Array.isArray(source?.tasks)) {
        for (const item of source.tasks) {
            const type = normalizeEntryType(item?.type);
            if (type === 'task') taskDates.add(activeKey);
            if (type === 'event') eventDates.add(activeKey);
        }
    }

    return { taskDates, eventDates };
}

function defaultState() {
    return {
        activeDate: logicalDateKey(),
        filter: 'open',
        sort: 'manual',
        scheduledOpen: false,
        pausedOpen: false,
        activeCol: 0,
        reminderLeadMin: 5,
        composerType: 'task',
        composerDuration: 30,
        composerIsContainer: false,
        acknowledgedIds: [],
        tasks: [
            { id: 't1', title: 'Prep morning handover notes', type: 'task', durationMin: 30, status: 'open', scheduledStart: null, carriedDays: 0, isContainer: false },
            { id: 't2', title: 'Stockroom reset & rotation', type: 'task', durationMin: 240, status: 'open', scheduledStart: null, carriedDays: 1, isContainer: false },
            { id: 't3', title: 'Quick email sweep', type: 'note', durationMin: 30, status: 'open', scheduledStart: 600, carriedDays: 0, isContainer: false },
        ],
        routines: [
            { id: 'r1', title: 'Morning Launch', durationMin: 30, items: [] },
            { id: 'r2', title: 'Evening Wind-Down', durationMin: 60, items: [] },
        ],
        routineBlocks: [],
    };
}

function loadState() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return defaultState();
        return { ...defaultState(), ...JSON.parse(raw) };
    } catch {
        return defaultState();
    }
}

function loadPresets() {
    try {
        const raw = localStorage.getItem(PRESETS_STORAGE_KEY);
        if (!raw) return DEFAULT_PRESETS.map((p) => ({ ...p }));
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed) || !parsed.length) return DEFAULT_PRESETS.map((p) => ({ ...p }));
        return parsed.map((p, idx) => ({
            id: String(p.id || `p_${idx}`),
            title: String(p.title || 'Preset task').trim(),
            type: normalizeEntryType(p.type),
            durationMin: Math.max(5, Number(p.durationMin) || 30),
        })).filter((p) => p.title);
    } catch {
        return DEFAULT_PRESETS.map((p) => ({ ...p }));
    }
}

function savePresets(presets) {
    try {
        localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(presets));
    } catch {}
}

function showUndoBanner(label, onUndo, durationMs = UNDO_MS) {
    if (window.app && typeof window.app.setDiUndo === 'function') {
        window.app.setDiUndo({ label, onUndo, durationMs });
        return;
    }
    window.dispatchEvent(new CustomEvent('bujo:undo', { detail: { label, onUndo, durationMs } }));
}

export function mount(el, ctx = {}) {
    const { body, destroy, setHeaderValue } = createSpreadContainer(el, {
        mode: 'date-only',
        value: formatSpreadDateHeading(logicalDateKey()),
    });
    const releaseScrollLock = acquireSpreadScrollLock(91);

    let state = loadState();
    let presets = loadPresets();
    let presetsDrawerOpen = false;
    let selectedPresetIds = new Set();
    let undoExpiresAt = 0;
    let dayClearTimer = null;
    let reminderInterval = null;
    let drag = null;
    let pendingBatchIds = null;
    let scoopSettleTimer = null;
    let scoopTimer = null;
    let scoopRaf = null;
    let scoopHoverId = null;
    let scoopHoverStart = 0;
    let lastScoopSample = null;
    let colHoverTimer = null;
    let lastHoveredCol = null;
    let activeGhost = null;
    let hintEl = null;
    let scrollRaf = null;
    let lastPointer = null;
    let pausedPopoverEl = null;
    let containerMovePopoverEl = null;
    let containerMoveMenuKey = null;
    let armedContainerMove = null;
    let expandedContainerKey = null;

    let morphKind = null;
    let morphSourceCol = null;
    let morphCloseTimer = null;
    let morphReturnTimer = null;
    let morphBackdropEl = null;
    let morphCardEl = null;
    let morphEntryType = null;
    let routineDropMode = null;
    let routineDropTargetId = null;

    function ensureDayBucket(dateKey) {
        if (!state.days || typeof state.days !== 'object') state.days = {};
        if (!state.days[dateKey]) {
            state.days[dateKey] = {
                tasks: [],
                routineBlocks: [],
                acknowledgedIds: [],
            };
        }
        return state.days[dateKey];
    }

    function syncActiveDayFromBucket() {
        const key = state.activeDate || logicalDateKey();
        const bucket = ensureDayBucket(key);
        state.activeDate = key;
        state.tasks = Array.isArray(bucket.tasks) ? bucket.tasks : [];
        state.routineBlocks = Array.isArray(bucket.routineBlocks) ? bucket.routineBlocks : [];
        state.acknowledgedIds = Array.isArray(bucket.acknowledgedIds) ? bucket.acknowledgedIds : [];
    }

    function saveState() {
        const key = state.activeDate || logicalDateKey();
        const bucket = ensureDayBucket(key);
        bucket.tasks = state.tasks;
        bucket.routineBlocks = state.routineBlocks;
        bucket.acknowledgedIds = state.acknowledgedIds;
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch {}
        ctx.onStateChange?.(state);
    }

    function clearMorphReturnTimer() {
        if (morphReturnTimer) {
            clearTimeout(morphReturnTimer);
            morphReturnTimer = null;
        }
    }

    function scheduleMorphReturnToTasks(delayMs = UNDO_MS) {
        clearMorphReturnTimer();
        morphReturnTimer = setTimeout(() => {
            morphReturnTimer = null;
            closeMorph({ returnToTasks: true });
        }, delayMs);
    }

    function ensureMorphNodes() {
        if (!morphBackdropEl) {
            morphBackdropEl = document.createElement('div');
            morphBackdropEl.className = 'dl-morph-backdrop';
            morphBackdropEl.addEventListener('click', () => {
                clearMorphReturnTimer();
                closeMorph();
            });
            document.body.appendChild(morphBackdropEl);
        }
        if (!morphCardEl) {
            morphCardEl = document.createElement('div');
            morphCardEl.className = 'dl-morph-card';
            morphCardEl.hidden = true;
            document.body.appendChild(morphCardEl);
        }
    }

    function computeMorphBounds(kind) {
        const pillsRow = body.querySelector('.dl-col-pills');
        const rowRect = pillsRow?.getBoundingClientRect();
        const pad = 12;
        const left = rowRect ? rowRect.left : pad;
        const width = rowRect ? rowRect.width : window.innerWidth - pad * 2;
        const top = rowRect ? rowRect.top : 72;
        const dockReserve = 96;
        const maxHeight = Math.max(240, window.innerHeight - top - dockReserve);

        if (kind === 'blocks') return { left, top, width, height: maxHeight };
        return { left, top, width, height: null };
    }

    function applyMorphBounds(target) {
        if (!morphCardEl || !target) return;
        morphCardEl.style.left = `${target.left}px`;
        morphCardEl.style.top = `${target.top}px`;
        morphCardEl.style.width = `${target.width}px`;
        if (target.height == null) {
            morphCardEl.style.height = 'auto';
        } else {
            morphCardEl.style.height = `${target.height}px`;
        }
    }

    function syncMorphTimeline() {
        if (!morphCardEl || morphKind !== 'blocks') return;
        const sourceTimeline = body.querySelector('#dlTimeline');
        const targetTimeline = morphCardEl.querySelector('#dlMorphTimeline');
        if (sourceTimeline && targetTimeline) {
            targetTimeline.innerHTML = sourceTimeline.innerHTML;
        }
    }

    function renderMorphContent(kind) {
        if (!morphCardEl) return;

        if (kind === 'tasks') {
            const activeType = normalizeEntryType(morphEntryType || state.composerType);
            morphEntryType = activeType;

            morphCardEl.innerHTML = `
                <div class="dl-morph-head">
                    <span class="dl-morph-title">New Task</span>
                    <button type="button" class="dl-morph-close" data-morph-close>Cancel</button>
                </div>
                <div class="dl-chip-row" id="dlMorphTypeRow">
                    <button type="button" class="dl-chip ${activeType === 'task' ? 'is-active' : ''}" data-morph-type="task"><span class="bujo-sig">•</span> Task</button>
                    <button type="button" class="dl-chip ${activeType === 'event' ? 'is-active' : ''}" data-morph-type="event"><span class="bujo-sig">○</span> Event</button>
                    <button type="button" class="dl-chip ${activeType === 'note' ? 'is-active' : ''}" data-morph-type="note"><span class="bujo-sig">–</span> Note</button>
                </div>
                <input id="dlMorphTaskInput" class="dl-quick-input" type="text" placeholder="What needs doing?" autocomplete="off" />
                <div class="dl-chip-row" id="dlMorphDurRow">
                    ${[15, 30, 60, 120, 240].map((d) => `
                        <button type="button" class="dl-chip ${state.composerDuration === d ? 'is-active' : ''}" data-morph-dur="${d}">${formatDuration(d)}</button>
                    `).join('')}
                </div>
                <label class="dl-chip-row" style="align-items:center;gap:8px;cursor:pointer;font-size:12px;font-weight:700;">
                    <input id="dlMorphContainerCheck" type="checkbox" ${state.composerIsContainer ? 'checked' : ''} />
                    <span>Time-slot backdrop (share slot with other tasks)</span>
                </label>
                <div class="dl-composer-foot">
                    <button type="button" class="dl-btn-secondary" data-morph-close>Cancel</button>
                    <button type="button" class="dl-btn-primary" id="dlMorphAddBtn">Add Task</button>
                </div>
            `;

            const inp = morphCardEl.querySelector('#dlMorphTaskInput');
            const containerCheck = morphCardEl.querySelector('#dlMorphContainerCheck');
            const refocusInput = () => {
                requestAnimationFrame(() => inp?.focus({ preventScroll: true }));
            };

            containerCheck?.addEventListener('change', () => {
                state.composerIsContainer = Boolean(containerCheck.checked);
            });

            const commitMorphTask = ({ keepOpen = false } = {}) => {
                const title = inp?.value.trim();
                if (!title) {
                    refocusInput();
                    return;
                }
                const chosenType = normalizeEntryType(morphEntryType || state.composerType);
                const isContainer = Boolean(containerCheck?.checked ?? state.composerIsContainer);
                state.composerType = chosenType;
                state.composerIsContainer = false;
                pushUndo(`Added "${title}"`);
                createTaskEntry(title, chosenType, state.composerDuration, isContainer);
                saveState();
                render();

                if (keepOpen) {
                    if (inp) inp.value = '';
                    if (containerCheck) containerCheck.checked = false;
                    refocusInput();
                } else {
                    closeMorph({ returnToTasks: true });
                }
            };

            morphCardEl.querySelectorAll('[data-morph-type]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    morphEntryType = normalizeEntryType(btn.dataset.morphType);
                    state.composerType = morphEntryType;
                    morphCardEl.querySelectorAll('[data-morph-type]').forEach((b) => {
                        b.classList.toggle('is-active', b === btn);
                    });
                    refocusInput();
                });
            });

            morphCardEl.querySelectorAll('[data-morph-dur]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    state.composerDuration = Number(btn.dataset.morphDur);
                    morphCardEl.querySelectorAll('[data-morph-dur]').forEach((b) => {
                        b.classList.toggle('is-active', b === btn);
                    });
                    refocusInput();
                });
            });

            morphCardEl.querySelector('#dlMorphAddBtn')?.addEventListener('click', () => commitMorphTask({ keepOpen: false }));
            inp?.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    commitMorphTask({ keepOpen: true });
                }
                if (e.key === 'Escape') {
                    clearMorphReturnTimer();
                    closeMorph();
                }
            });
            morphCardEl.querySelectorAll('[data-morph-close]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    clearMorphReturnTimer();
                    closeMorph();
                });
            });
            refocusInput();
            return;
        }

        if (kind === 'blocks') {
            morphCardEl.innerHTML = `
                <div class="dl-morph-head">
                    <span class="dl-morph-title">Drop into Time Block</span>
                    <button type="button" class="dl-morph-close" data-morph-close>Close</button>
                </div>
                <div id="dlMorphTimelineWrap" class="tb-scroll">
                    <div id="dlMorphTimeline" class="tb-canvas"></div>
                    <div id="dlMorphDropInd" class="dl-drop-indicator" hidden></div>
                </div>
            `;
            syncMorphTimeline();
            morphCardEl.querySelector('[data-morph-close]')?.addEventListener('click', () => {
                clearMorphReturnTimer();
                closeMorph();
            });
            return;
        }

        if (kind === 'routines') {
            morphCardEl.innerHTML = `
                <div class="dl-morph-head">
                    <span class="dl-morph-title">Routines</span>
                    <button type="button" class="dl-morph-close" data-morph-close>Close</button>
                </div>
                <div class="dl-routine-zones dl-routine-zones--two">
                    <div class="dl-routine-zone" data-routine-mode="new">Create new routine</div>
                    <div class="dl-routine-zone" data-routine-mode="existing">Add to existing routine</div>
                </div>
                <div id="dlRoutineMorphFollowup" class="dl-routine-followup" hidden></div>
            `;
            morphCardEl.querySelector('[data-morph-close]')?.addEventListener('click', () => {
                clearMorphReturnTimer();
                closeMorph();
            });
        }
    }

    function openMorph(kind, sourceCol, { passthrough = false } = {}) {
        clearMorphReturnTimer();
        ensureMorphNodes();
        if (morphCloseTimer) {
            clearTimeout(morphCloseTimer);
            morphCloseTimer = null;
        }
        morphKind = kind;
        morphSourceCol = sourceCol;
        routineDropMode = null;
        routineDropTargetId = null;
        if (kind === 'tasks') morphEntryType = normalizeEntryType(state.composerType);

        const sourcePill = body.querySelector(`.dl-col-pill[data-col="${sourceCol}"]`);
        const rect = sourcePill?.getBoundingClientRect();
        body.querySelectorAll('.dl-col-pill').forEach((p) => p.classList.toggle('is-morph-hidden', p === sourcePill));

        morphBackdropEl.classList.toggle('is-passthrough', passthrough);
        morphBackdropEl.classList.add('is-open');

        morphCardEl.dataset.morphKind = kind;
        morphCardEl.hidden = false;
        if (rect) {
            morphCardEl.style.left = `${rect.left}px`;
            morphCardEl.style.top = `${rect.top}px`;
            morphCardEl.style.width = `${rect.width}px`;
            morphCardEl.style.height = kind === 'blocks' ? `${rect.height}px` : 'auto';
        }
        renderMorphContent(kind);

        requestAnimationFrame(() => {
            applyMorphBounds(computeMorphBounds(kind));
        });
    }

    function closeMorph({ returnToTasks = false } = {}) {
        clearMorphReturnTimer();
        if (!morphCardEl || morphCardEl.hidden) return;

        const sourcePill = body.querySelector(`.dl-col-pill[data-col="${morphSourceCol ?? 0}"]`);
        const currentRect = morphCardEl.getBoundingClientRect();
        const targetRect = sourcePill?.getBoundingClientRect();

        morphCardEl.style.transition = 'none';
        morphCardEl.style.left = `${currentRect.left}px`;
        morphCardEl.style.top = `${currentRect.top}px`;
        morphCardEl.style.width = `${currentRect.width}px`;
        morphCardEl.style.height = `${currentRect.height}px`;
        morphCardEl.classList.add('is-collapsing');

        morphCardEl.getBoundingClientRect();
        morphCardEl.style.transition = '';

        requestAnimationFrame(() => {
            if (targetRect) {
                morphCardEl.style.left = `${targetRect.left}px`;
                morphCardEl.style.top = `${targetRect.top}px`;
                morphCardEl.style.width = `${targetRect.width}px`;
                morphCardEl.style.height = `${targetRect.height}px`;
            }
            morphCardEl.style.opacity = '0';
        });

        morphBackdropEl?.classList.remove('is-open', 'is-passthrough');

        let settled = false;
        const finish = (e) => {
            if (settled || (e && e.target !== morphCardEl)) return;
            settled = true;
            morphCardEl?.removeEventListener('transitionend', finish);
            clearTimeout(fallbackTimer);
            if (!morphCardEl) return;
            morphCardEl.hidden = true;
            morphCardEl.classList.remove('is-collapsing');
            morphCardEl.style.cssText = '';
            morphCardEl.innerHTML = '';
            delete morphCardEl.dataset.morphKind;
            body.querySelectorAll('.dl-col-pill.is-morph-hidden, .dl-col-pill.is-expanded-label')
                .forEach((p) => p.classList.remove('is-morph-hidden', 'is-expanded-label'));
            morphKind = null;
            morphSourceCol = null;
            routineDropMode = null;
            routineDropTargetId = null;
            if (returnToTasks && state.activeCol !== 0) setCol(0);
        };

        morphCardEl.addEventListener('transitionend', finish);
        const fallbackTimer = setTimeout(finish, 340);
    }

    function destroyMorphNodes() {
        clearMorphReturnTimer();
        if (morphCloseTimer) {
            clearTimeout(morphCloseTimer);
            morphCloseTimer = null;
        }
        morphBackdropEl?.remove();
        morphCardEl?.remove();
        morphBackdropEl = null;
        morphCardEl = null;
        morphKind = null;
        morphSourceCol = null;
    }

    function ensureContainerMovePopover() {
        if (containerMovePopoverEl) return containerMovePopoverEl;
        containerMovePopoverEl = document.createElement('div');
        containerMovePopoverEl.id = 'dlContainerMovePopover';
        containerMovePopoverEl.className = 'dl-container-move-popover';
        containerMovePopoverEl.hidden = true;
        containerMovePopoverEl.innerHTML = `
            <button type="button" class="dl-container-move-option" data-move-mode="block">Block only</button>
            <button type="button" class="dl-container-move-option" data-move-mode="with-contents">Block + contents</button>
        `;
        containerMovePopoverEl.addEventListener('pointerdown', (ev) => ev.stopPropagation());
        containerMovePopoverEl.addEventListener('click', (ev) => {
            const opt = ev.target.closest('[data-move-mode]');
            if (!opt || !containerMoveMenuKey) return;
            ev.stopPropagation();
            const [kind, id] = containerMoveMenuKey.split(':');
            armedContainerMove = {
                key: containerMoveMenuKey,
                kind,
                id,
                mode: opt.dataset.moveMode === 'with-contents' ? 'with-contents' : 'block',
            };
            containerMoveMenuKey = null;
            hideContainerMovePopover();
            render();
        });
        document.body.appendChild(containerMovePopoverEl);
        return containerMovePopoverEl;
    }

    function hideContainerMovePopover() {
        containerMoveMenuKey = null;
        if (containerMovePopoverEl) containerMovePopoverEl.hidden = true;
    }

    function positionContainerMovePopover(key) {
        const pop = ensureContainerMovePopover();
        const card =
            body.querySelector(`[data-block-key="${key}"]`) ||
            morphCardEl?.querySelector(`[data-block-key="${key}"]`);
        if (!card) {
            hideContainerMovePopover();
            return;
        }

        pop.hidden = false;

        const cr = card.getBoundingClientRect();
        const tlWrap = (morphCardEl && !morphCardEl.hidden && morphKind === 'blocks')
            ? morphCardEl.querySelector('#dlMorphTimelineWrap')
            : q('#dlTimelineWrap');
        const tr = tlWrap?.getBoundingClientRect();

        const headerEl =
            el.closest('.spread-shell')?.querySelector('.spread-header') ||
            document.querySelector('.spread-header');
        const headerBottom = headerEl ? headerEl.getBoundingClientRect().bottom : 0;
        const minTop = Math.max(76, headerBottom + 8);

        const pad = 10;
        const popRect = pop.getBoundingClientRect();
        const popHeight = popRect.height || 92;
        const popWidth = popRect.width || 156;

        const baseLeft = tr ? tr.left : cr.left;
        const left = Math.max(pad, Math.min(window.innerWidth - popWidth - pad, baseLeft - 4));
        const top = Math.max(minTop, Math.min(window.innerHeight - popHeight - pad, cr.top));

        pop.style.left = `${left}px`;
        pop.style.top = `${top}px`;
    }

    function destroyContainerMovePopover() {
        containerMoveMenuKey = null;
        if (containerMovePopoverEl) {
            try { containerMovePopoverEl.remove(); } catch {}
            containerMovePopoverEl = null;
        }
    }

    function collectContainedEntries(containerStart, containerEnd, excludeKey) {
        const containedTasks = state.tasks
            .filter((t) =>
                t.scheduledStart != null &&
                `task:${t.id}` !== excludeKey &&
                t.scheduledStart >= containerStart &&
                t.scheduledStart < containerEnd
            )
            .map((t) => ({ kind: 'task', id: t.id, origStart: t.scheduledStart, dur: t.durationMin || 30 }));

        const containedRoutines = state.routineBlocks
            .filter((b) =>
                `routine-block:${b.id}` !== excludeKey &&
                b.start >= containerStart &&
                b.start < containerEnd
            )
            .map((b) => ({ kind: 'routine-block', id: b.id, origStart: b.start, dur: b.durationMin || 30 }));

        return [...containedTasks, ...containedRoutines];
    }

    function clearLeftDwell() {
        if (leftDwellTimer) {
            clearTimeout(leftDwellTimer);
            leftDwellTimer = null;
        }
    }

    function clearColHoverDwell() {
        if (colHoverTimer) {
            clearTimeout(colHoverTimer);
            colHoverTimer = null;
        }
        lastHoveredCol = null;
        body.querySelectorAll('.dl-col-pill.is-drag-expanded').forEach((n) => n.classList.remove('is-drag-expanded'));
    }

    let edgeDockOpen = false;

    function handleDragColDwell(clientX, clientY) {
        if (!drag || edgeDockOpen) {
            clearColHoverDwell();
            return;
        }
        if (morphCardEl && !morphCardEl.hidden && (morphKind === 'blocks' || morphKind === 'routines')) {
            const mr = morphCardEl.getBoundingClientRect();
            if (clientX >= mr.left && clientX <= mr.right && clientY >= mr.top && clientY <= mr.bottom) {
                return;
            }
        }

        const hit = document.elementFromPoint(clientX, clientY);
        const pill = hit?.closest?.('.dl-col-pill[data-col="1"], .dl-col-pill[data-col="2"]');
        const col = pill ? Number(pill.dataset.col) : null;

        if (col === null) {
            clearTimeout(colHoverTimer);
            colHoverTimer = null;
            lastHoveredCol = null;
            return;
        }
        if (col === lastHoveredCol || morphSourceCol === col) return;

        lastHoveredCol = col;
        clearTimeout(colHoverTimer);
        colHoverTimer = setTimeout(() => {
            if (!drag || edgeDockOpen) return;
            body.querySelectorAll('.dl-col-pill.is-drag-expanded').forEach((n) => n.classList.remove('is-drag-expanded'));
            pill.classList.add('is-drag-expanded');
            if (col === 1) {
                openMorph('blocks', 1, { passthrough: true });
            } else if (col === 2) {
                openMorph('routines', 2, { passthrough: true });
            }
        }, COL_DWELL_MS);
    }

    function clearScoopVisuals() {
        body.querySelectorAll('.is-scoop-hover, .is-scooped').forEach((row) => {
            row.classList.remove('is-scoop-hover', 'is-scooped');
            row.style.removeProperty('--scoop-progress');
        });
    }

    function syncScoopedRowClasses() {
        const scoopedSet = new Set(drag?.scoopedIds || []);
        body.querySelectorAll('#dlTaskList .dl-row').forEach((row) => {
            const id = row.querySelector('[data-drag-kind="task"]')?.dataset.dragId;
            const isScooped = Boolean(id && scoopedSet.has(id));
            row.classList.toggle('is-scooped', isScooped);
            if (isScooped) {
                row.classList.remove('is-scoop-hover');
                row.style.removeProperty('--scoop-progress');
            }
        });
    }

    function stopScoopDwell() {
        if (scoopSettleTimer) {
            clearTimeout(scoopSettleTimer);
            scoopSettleTimer = null;
        }
        if (scoopTimer) {
            clearTimeout(scoopTimer);
            scoopTimer = null;
        }
        if (scoopRaf) {
            cancelAnimationFrame(scoopRaf);
            scoopRaf = null;
        }
        if (scoopHoverId) {
            const prev = body.querySelector(`[data-drag-id="${scoopHoverId}"]`)?.closest('.dl-row');
            prev?.classList.remove('is-scoop-hover');
            prev?.style.removeProperty('--scoop-progress');
        }
        scoopHoverId = null;
        scoopHoverStart = 0;
    }

    function getDraggedBatch() {
        if (!drag) return [];
        const ids = [drag.id, ...(drag.scoopedIds || [])];
        const seen = new Set();
        const batch = [];
        for (const id of ids) {
            if (seen.has(id)) continue;
            seen.add(id);
            const item = id === drag.id ? drag.item : state.tasks.find((t) => t.id === id);
            if (item) batch.push(item);
        }
        return batch;
    }

    function syncGhostStack() {
        if (!drag?.ghost) return;
        const extraCount = (drag.scoopedIds || []).length;
        drag.ghost.classList.toggle('has-stack', extraCount > 0);
        let stackEl = drag.ghost.querySelector('.dl-ghost-stack');
        if (extraCount > 0 && !stackEl) {
            stackEl = document.createElement('div');
            stackEl.className = 'dl-ghost-stack';
            drag.ghost.appendChild(stackEl);
        } else if (extraCount === 0 && stackEl) {
            stackEl.remove();
        }
    }

    function updateHoverScoop(clientX, clientY) {
        if (!drag || drag.kind !== 'task' || drag.sourceCol !== 0 || edgeDockOpen) {
            lastScoopSample = null;
            stopScoopDwell();
            return;
        }

        const now = performance.now();
        let speed = 0;
        if (lastScoopSample) {
            const dt = Math.max(1, now - lastScoopSample.t);
            const dist = Math.hypot(clientX - lastScoopSample.x, clientY - lastScoopSample.y);
            speed = dist / dt;
        }
        lastScoopSample = { x: clientX, y: clientY, t: now };

        const hit = document.elementFromPoint(clientX, clientY);
        const row = hit?.closest('#dlTaskList .dl-row');
        const handle = row?.querySelector('[data-drag-kind="task"]');
        const candidateId = handle?.dataset.dragId || null;

        const alreadyInBatch = !candidateId || candidateId === drag.id || drag.scoopedIds.includes(candidateId);
        if (alreadyInBatch) {
            stopScoopDwell();
            return;
        }

        if (scoopHoverId === candidateId && !scoopHoverStart && speed > SCOOP_MAX_SPEED_PX_PER_MS) {
            clearTimeout(scoopSettleTimer);
            scoopSettleTimer = setTimeout(() => {
                const liveRow = row?.isConnected
                    ? row
                    : body.querySelector(`[data-drag-id="${candidateId}"]`)?.closest('.dl-row');
                if (drag && scoopHoverId === candidateId && liveRow?.isConnected) {
                    armScoopProgress(candidateId, liveRow);
                }
            }, SCOOP_SETTLE_MS);
            return;
        }

        if (scoopHoverId !== candidateId) {
            stopScoopDwell();
            scoopHoverId = candidateId;
            scoopSettleTimer = setTimeout(() => {
                const liveRow = row?.isConnected
                    ? row
                    : body.querySelector(`[data-drag-id="${candidateId}"]`)?.closest('.dl-row');
                if (drag && scoopHoverId === candidateId && liveRow?.isConnected) {
                    armScoopProgress(candidateId, liveRow);
                }
            }, SCOOP_SETTLE_MS);
        }
    }

    function armScoopProgress(candidateId, row) {
        scoopSettleTimer = null;
        if (!drag || scoopHoverId !== candidateId || !row?.isConnected) return;

        if (scoopRaf) {
            cancelAnimationFrame(scoopRaf);
            scoopRaf = null;
        }

        scoopHoverStart = performance.now();
        row.classList.add('is-scoop-hover');
        row.style.setProperty('--scoop-progress', '0%');

        const tickProgress = (now) => {
            if (!drag || scoopHoverId !== candidateId || !row.isConnected || !scoopHoverStart) return;
            const pct = Math.min(100, Math.max(0, ((now - scoopHoverStart) / SCOOP_DWELL_MS) * 100));
            row.style.setProperty('--scoop-progress', `${pct.toFixed(1)}%`);
            if (pct < 100) {
                scoopRaf = requestAnimationFrame(tickProgress);
            }
        };
        scoopRaf = requestAnimationFrame(tickProgress);

        scoopTimer = setTimeout(() => {
            if (!drag || scoopHoverId !== candidateId) return;
            if (!drag.scoopedIds.includes(candidateId)) {
                drag.scoopedIds.push(candidateId);
            }
            const targetRow = row?.isConnected
                ? row
                : body.querySelector(`[data-drag-id="${candidateId}"]`)?.closest('.dl-row');
            targetRow?.classList.remove('is-scoop-hover');
            targetRow?.style.removeProperty('--scoop-progress');
            targetRow?.classList.add('is-scooped');
            syncGhostStack();
            stopScoopDwell();
        }, SCOOP_DWELL_MS);
    }

    function clearGhost() {
        stopScoopDwell();
        clearScoopVisuals();
        clearColHoverDwell();
        if (drag?.ghost) {
            try { drag.ghost.remove(); } catch {}
            drag.ghost = null;
        }
        if (activeGhost) {
            try { activeGhost.remove(); } catch {}
            activeGhost = null;
        }
        if (hintEl) {
            try { hintEl.remove(); } catch {}
            hintEl = null;
        }
        document.querySelectorAll('.dl-ghost, .dl-drag-hint').forEach((node) => node.remove());
        body.querySelectorAll('.is-source-lifted').forEach((node) => node.classList.remove('is-source-lifted'));
        body.querySelector('#dlTimelineWrap')?.classList.remove('is-drop-armed');
        morphCardEl?.querySelector('#dlMorphTimelineWrap')?.classList.remove('is-drop-armed');
        body.querySelectorAll('.dl-col-pill.is-drop-target').forEach((n) => n.classList.remove('is-drop-target'));
        body.querySelectorAll('.dl-col-pill.is-drag-over').forEach((n) => n.classList.remove('is-drag-over'));
        body.querySelectorAll('.is-drop-ring').forEach((n) => n.classList.remove('is-drop-ring'));
    }

    function stopAutoScroll() {
        if (scrollRaf) {
            cancelAnimationFrame(scrollRaf);
            scrollRaf = null;
        }
    }

    function snapMin(val) {
        return Math.ceil(val / SNAP_MIN) * SNAP_MIN;
    }

    function computePlacementPlan(placedKind, placedId, startMin, durationMin, placedIsContainer = false) {
        const maxEnd = END_HOUR * 60;
        const clampedStart = Math.max(START_HOUR * 60, Math.min(maxEnd - durationMin, startMin));

        const entries = [
            ...state.tasks
                .filter((t) => {
                    if (t.scheduledStart == null) return false;
                    if (placedKind === 'task' && t.id === placedId) return false;
                    if (!placedIsContainer && t.isContainer) return false;
                    if (placedIsContainer && !t.isContainer) return false;
                    return true;
                })
                .map((t) => ({ key: `task:${t.id}`, kind: 'task', id: t.id, start: t.scheduledStart, dur: t.durationMin || 30 })),
            ...state.routineBlocks
                .filter((b) => !(placedKind === 'routine-block' && b.id === placedId))
                .map((b) => ({ key: `routine-block:${b.id}`, kind: 'routine-block', id: b.id, start: b.start, dur: b.durationMin || 30 })),
        ].sort((a, b) => a.start - b.start);

        const shifts = new Map();
        let cursorEnd = clampedStart + durationMin;
        let bumpedCount = 0;

        for (const entry of entries) {
            const entryEnd = entry.start + entry.dur;
            const overlaps = entry.start < cursorEnd && entryEnd > clampedStart;
            if (overlaps) {
                const nextStart = Math.min(maxEnd - entry.dur, snapMin(cursorEnd));
                if (nextStart !== entry.start) {
                    bumpedCount++;
                    shifts.set(entry.key, nextStart);
                }
                cursorEnd = Math.max(cursorEnd, nextStart + entry.dur);
            } else if (entry.start >= clampedStart) {
                cursorEnd = Math.max(cursorEnd, entryEnd);
            }
        }

        return { startMin: clampedStart, shifts, bumpedCount };
    }

    function applyPlacementWithBump(placedKind, placedId, startMin, durationMin) {
        const placedTask = placedKind === 'task' ? state.tasks.find((x) => x.id === placedId) : null;
        const plan = computePlacementPlan(placedKind, placedId, startMin, durationMin, Boolean(placedTask?.isContainer));

        if (placedKind === 'task') {
            if (placedTask) {
                placedTask.scheduledStart = plan.startMin;
                state.acknowledgedIds = state.acknowledgedIds.filter((id) => id !== placedTask.id);
            }
        } else if (placedKind === 'routine-block') {
            const b = state.routineBlocks.find((x) => x.id === placedId);
            if (b) b.start = plan.startMin;
        }

        for (const [key, nextStart] of plan.shifts.entries()) {
            const [kind, id] = key.split(':');
            if (kind === 'task') {
                const t = state.tasks.find((x) => x.id === id);
                if (t) t.scheduledStart = nextStart;
            } else if (kind === 'routine-block') {
                const b = state.routineBlocks.find((x) => x.id === id);
                if (b) b.start = nextStart;
            }
        }

        return { startMin: plan.startMin, bumpedCount: plan.bumpedCount };
    }

    if (!state.days || typeof state.days !== 'object') {
        const seedKey = state.activeDate || logicalDateKey();
        state.days = {
            [seedKey]: {
                tasks: Array.isArray(state.tasks) ? state.tasks : [],
                routineBlocks: Array.isArray(state.routineBlocks) ? state.routineBlocks : [],
                acknowledgedIds: Array.isArray(state.acknowledgedIds) ? state.acknowledgedIds : [],
            },
        };
    }
    syncActiveDayFromBucket();

    const todayKey = logicalDateKey();
    if (state.activeDate !== todayKey) {
        const carried = state.tasks
            .filter((t) => t.status === 'open' || t.status === 'paused')
            .map((t) => ({
                ...t,
                scheduledStart: null,
                carriedDays: (t.carriedDays || 0) + 1,
            }));
        state.tasks = carried;
        state.routineBlocks = [];
        state.acknowledgedIds = [];
        state.activeDate = todayKey;
        saveState();
        if (carried.length > 0) {
            setTimeout(() => {
                notifyDock('celebrate', `${carried.length} task${carried.length === 1 ? '' : 's'} carried forward`);
            }, 250);
        }
    }

    function snapshotState() {
        return JSON.stringify({
            tasks: state.tasks,
            routines: state.routines,
            routineBlocks: state.routineBlocks,
            acknowledgedIds: state.acknowledgedIds,
        });
    }

    function restoreSnapshot(snap) {
        clearMorphReturnTimer();
        const restored = JSON.parse(snap);
        state.tasks = restored.tasks;
        state.routines = restored.routines || state.routines;
        state.routineBlocks = restored.routineBlocks;
        state.acknowledgedIds = restored.acknowledgedIds;
        saveState();
        render();
        syncMorphTimeline();
        dayArch.sync();
    }

    function pushUndo(label) {
        const snap = snapshotState();
        notifyDock('undo', label, () => restoreSnapshot(snap));
    }

    function notifyDock(kind, label, onUndo, onAck) {
        if (kind === 'undo') {
            undoExpiresAt = Date.now() + UNDO_MS;
            if (typeof ctx.dock?.showUndo === 'function') {
                ctx.dock.showUndo(label, onUndo, UNDO_MS);
                return;
            }
            if (typeof window.app?.setDiUndo === 'function') {
                window.app.setDiUndo({ label, onUndo, durationMs: UNDO_MS });
                return;
            }
            showUndoBanner(label, onUndo, UNDO_MS);
            return;
        }

        if (kind === 'celebrate') {
            if (window.app && typeof window.app.setDiFlash === 'function') {
                window.app.setDiFlash(label);
                return;
            }
            if (typeof ctx.dock?.showCelebrate === 'function') {
                ctx.dock.showCelebrate(label);
            }
            return;
        }

        if (kind === 'reminder' && typeof ctx.dock?.showReminder === 'function') {
            ctx.dock.showReminder(label, onAck);
        }
    }

    const pinnedIds = (() => {
        try {
            const saved = JSON.parse(localStorage.getItem('bujo_migration_pinned_ids') || 'null');
            return Array.isArray(saved) ? saved : undefined;
        } catch {
            return undefined;
        }
    })();

    const { grid, overflow } = splitMigrationActions(pinnedIds);
    const dockItems = [
        ...grid.map((a) => ({
            id: a.id,
            label: a.label,
            sub: a.kind === 'quick-card' ? 'Choose timing / options' : 'Apply immediately',
            tone: a.id === 'pause' ? 'amber' : a.tone,
            action: a,
        })),
        ...(overflow.length ? [{ divider: true }] : []),
        ...overflow.map((a) => ({
            id: a.id,
            label: a.label,
            sub: a.kind === 'quick-card' ? 'Choose timing / options' : 'Apply immediately',
            tone: a.id === 'pause' ? 'amber' : a.tone,
            action: a,
        })),
    ];

    const edgeDock = createEdgeSideDock({
        title: 'Migrate to',
        items: dockItems,
        edgeZonePx: EDGE_PX,
        onOpenChange(isOpen) {
            edgeDockOpen = isOpen;
            if (isOpen) {
                clearLeftDwell();
                clearColHoverDwell();
                if (state.pausedOpen) {
                    state.pausedOpen = false;
                }
                hideContainerMovePopover();
            } else {
                pendingBatchIds = null;
                clearGhost();
                if (window.innerWidth <= 820 && state.activeCol !== 0) {
                    setCol(0);
                }
            }
        },
        onSelect(chosen, payload) {
            const action = chosen?.action || chosen;
            const batch = Array.isArray(payload) && payload.length
                ? payload
                : (drag?.item ? [drag.item] : []);
            const primaryTask = batch[0] || drag?.item;
            if (!action || !primaryTask) return;

            const batchIds = batch.map((t) => t.id);
            const targets = state.tasks.filter((t) => batchIds.includes(t.id));
            if (!targets.length) return;

            const snap = snapshotState();
            const payloadMeta = { mode: 'tomorrow', label: 'Tomorrow' };

            if (action.id === 'delete') {
                const idSet = new Set(batchIds);
                state.tasks = state.tasks.filter((t) => !idSet.has(t.id));
            } else if (action.id === 'someday') {
                targets.forEach((t) => { t.status = 'someday'; t.scheduledStart = null; });
            } else if (action.id === 'pause') {
                const now = Date.now();
                targets.forEach((t) => {
                    t.status = 'paused';
                    t.scheduledStart = null;
                    t.pausedAt = now;
                    delete t.pausedUntil;
                });
            } else if (action.id === 'reschedule') {
                targets.forEach((t) => {
                    t.status = 'rescheduled';
                    t.scheduledStart = null;
                    t.carriedDays = (t.carriedDays || 0) + 1;
                    t.rescheduleTarget = payloadMeta;
                });
            } else if (action.id === 'note') {
                targets.forEach((t) => { t.type = 'note'; t.scheduledStart = null; });
            } else if (action.id === 'duplicate') {
                targets.slice().reverse().forEach((t, idx) => {
                    state.tasks.unshift({ ...t, id: `t_${Date.now()}_${idx}`, scheduledStart: null });
                });
            } else if (action.id === 'waiting') {
                targets.forEach((t) => { t.status = 'waiting'; t.scheduledStart = null; });
            }

            const undoLabel = targets.length > 1
                ? `${action.label} · ${targets.length} tasks`
                : action.onApply?.(primaryTask, payloadMeta)?.undoLabel || `${action.label} "${primaryTask.title}"`;

            pendingBatchIds = null;
            saveState();
            render();
            checkDayClear();
            notifyDock('undo', undoLabel, () => restoreSnapshot(snap));
        },
    });

    const offRouteChange = ctx.hub?.on?.('route:change', () => {
        edgeDock.cancel();
    });

    function isDayCleared() {
        const remaining = state.tasks.filter((t) => t.status === 'open' && t.scheduledStart == null);
        return state.tasks.length > 0 && remaining.length === 0;
    }

    function checkDayClear() {
        clearTimeout(dayClearTimer);
        if (!isDayCleared()) return;

        const waitMs = Math.max(0, undoExpiresAt - Date.now());
        if (waitMs > 0) {
            dayClearTimer = setTimeout(() => {
                dayClearTimer = null;
                if (isDayCleared() && Date.now() >= undoExpiresAt - 20) {
                    notifyDock('celebrate', 'Day cleared · all tasks handled');
                }
            }, waitMs + 120);
            return;
        }

        notifyDock('celebrate', 'Day cleared · all tasks handled');
    }

    function checkUpcomingReminders() {
        const now = new Date();
        const nowMin = now.getHours() * 60 + now.getMinutes();
        const lead = Number(state.reminderLeadMin ?? 5);
        if (lead <= 0) return;

        const nextTask = state.tasks.find(
            (t) =>
                t.status === 'open' &&
                t.scheduledStart != null &&
                !state.acknowledgedIds.includes(t.id) &&
                t.scheduledStart - nowMin <= lead &&
                t.scheduledStart - nowMin >= -5
        );
        if (!nextTask) return;

        const minsAway = Math.max(0, nextTask.scheduledStart - nowMin);
        const label = minsAway === 0
            ? `Starting now · ${nextTask.title}`
            : `Starts in ${minsAway}m · ${nextTask.title}`;

        notifyDock('reminder', label, null, () => {
            state.acknowledgedIds.push(nextTask.id);
            saveState();
        });
    }

    function startTaskFocus(task, sourceRow) {
        if (!task) return;
        const durationMin = Math.max(1, Number(task.durationMin) || 30);
        const rect = sourceRow?.getBoundingClientRect?.() || null;
        const sourceRect = rect
            ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height }
            : null;

        if (typeof window.app?.startTaskFocusTimer === 'function') {
            window.app.startTaskFocusTimer({
                title: task.title,
                durationMin,
                sourceRect,
                isRoutine: false,
            });
            return;
        }
        if (typeof ctx.dock?.startTimer === 'function') {
            ctx.dock.startTimer({ id: task.id, title: task.title, durationMin, source: 'task' });
            return;
        }
        notifyDock('celebrate', `Focus started · ${task.title} (${formatDuration(durationMin)})`);
    }

    body.innerHTML = `
        <div class="dl-shell">
            <div class="dl-spread-top">
                <div class="dl-col-pills" role="tablist" aria-label="Daily Log pages">
                    <span class="dl-col-thumb" aria-hidden="true"></span>
                    <div class="dl-col-pill is-active" role="tab" aria-selected="true" data-col="0">
                        <div class="dl-pill-top">
                            <span class="dl-pill-title">Tasks</span>
                            <button type="button" class="dl-pill-add-btn" data-dl-task-plus aria-label="Add task">+</button>
                        </div>
                        <span class="dl-pill-sub" id="dlTaskPillSub">Queue</span>
                    </div>
                    <button type="button" class="dl-col-pill" role="tab" aria-selected="false" data-col="1">
                        <div class="dl-pill-top"><span class="dl-pill-title">Time Blocks</span></div>
                        <span class="dl-pill-sub">06:00 – 23:00</span>
                    </button>
                    <button type="button" class="dl-col-pill" role="tab" aria-selected="false" data-col="2">
                        <div class="dl-pill-top"><span class="dl-pill-title">Routines</span></div>
                        <span class="dl-pill-sub">Drag to plan</span>
                    </button>
                </div>

                <div class="dl-composer" id="dlComposer">
                    <button id="dlAddOrb" class="dl-add-orb" type="button" aria-label="Add entry" aria-expanded="false">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round">
                            <path d="M12 5v14M5 12h14"/>
                        </svg>
                    </button>
                    <div class="dl-composer-sheet">
                        <div class="dl-composer-head">
                            <input id="dlQuickInput" class="dl-quick-input" type="text" placeholder="Add task, event, or note..." autocomplete="off" />
                        </div>
                        <div class="dl-composer-body">
                            <div class="dl-preset-bar">
                                <button type="button" id="dlPresetsToggle" class="dl-preset-trigger" aria-expanded="false">
                                    <span>Presets</span>
                                    <span id="dlPresetCountBadge" class="dl-preset-badge" hidden>0</span>
                                </button>
                            </div>
                            <div id="dlPresetsDrawer" class="dl-presets-drawer" hidden>
                                <div class="dl-presets-top">
                                    <button type="button" id="dlAddPresetsToListBtn" class="dl-btn-primary dl-presets-commit" disabled aria-disabled="true">
                                        Add to task list
                                    </button>
                                </div>
                                <div id="dlPresetsList" class="dl-presets-list"></div>
                                <div class="dl-preset-create">
                                    <input id="dlNewPresetInput" type="text" class="dl-preset-new-input" placeholder="Save new preset..." autocomplete="off" />
                                    <button type="button" id="dlSavePresetBtn" class="dl-btn-secondary">Save</button>
                                </div>
                            </div>
                            <div class="dl-chip-row" id="dlTypeRow">
                                <button type="button" class="dl-chip is-active" data-type="task"><span class="bujo-sig">•</span> Task</button>
                                <button type="button" class="dl-chip" data-type="event"><span class="bujo-sig">○</span> Event</button>
                                <button type="button" class="dl-chip" data-type="note"><span class="bujo-sig">–</span> Note</button>
                            </div>
                            <div class="dl-chip-row" id="dlDurRow">
                                <button type="button" class="dl-chip" data-dur="15">15m</button>
                                <button type="button" class="dl-chip is-active" data-dur="30">30m</button>
                                <button type="button" class="dl-chip" data-dur="60">1h</button>
                                <button type="button" class="dl-chip" data-dur="120">2h</button>
                                <button type="button" class="dl-chip" data-dur="240">4h</button>
                            </div>
                            <label class="dl-chip-row" style="align-items:center;gap:8px;cursor:pointer;font-size:12px;font-weight:700;">
                                <input id="dlContainerCheck" type="checkbox" />
                                <span>Time-slot backdrop (share slot with other tasks)</span>
                            </label>
                            <div class="dl-composer-foot">
                                <button type="button" id="dlOpenTaskBtn" class="dl-btn-secondary is-disabled" disabled aria-disabled="true">Open task</button>
                                <button type="button" id="dlCommitBtn" class="dl-btn-primary">Add</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="dl-edge-glow dl-edge-left" id="dlEdgeLeft" aria-hidden="true"></div>
            <div class="dl-edge-glow dl-edge-right" id="dlEdgeRight" aria-hidden="true"></div>

            <div class="dl-board-viewport" id="dlViewport">
                <div class="dl-board-track" id="dlTrack" data-active-col="0">
                    <section class="dl-col is-active" data-col="0">
                        <div class="dl-tasks-sticky-top">
                            <div class="dl-controls dl-controls--top">
                                <div class="dl-filter-row" id="dlFilterRow">
                                    <button type="button" class="dl-chip is-active" data-filter="open">Open</button>
                                    <button type="button" class="dl-chip" data-filter="all">All</button>
                                    <button type="button" class="dl-chip" data-filter="done">Done</button>
                                    <select id="dlSortSelect" class="dl-sort-select" aria-label="Sort tasks">
                                        <option value="manual">Manual</option>
                                        <option value="duration">Duration</option>
                                        <option value="newest">Newest</option>
                                    </select>
                                </div>
                                <div class="dl-tasks-head-actions">
                                    <div class="dl-paused-expandable" id="dlPausedWrap">
                                        <button type="button" id="dlPausedToggle" class="dl-paused-pill dl-paused-pill--amber" aria-expanded="false" aria-label="Paused tasks">
                                            <span class="dl-paused-icon" aria-hidden="true">⏸</span>
                                            <span id="dlPausedLabel">Paused · 0</span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div class="dl-tasks-scroll" id="dlTasksScroll">
                            <div id="dlTaskList" class="dl-list"></div>
                            <div class="dl-drawer dl-sched-card" id="dlSchedCard" data-collapsed="true">
                                <button type="button" id="dlSchedToggle" class="dl-sched-card-head" aria-expanded="false">
                                    <span id="dlSchedLabel" class="dl-sched-card-title">Scheduled (0)</span>
                                    <span class="dl-drawer-chevron" aria-hidden="true">▾</span>
                                </button>
                                <div id="dlSchedBody" class="dl-drawer-body" hidden></div>
                            </div>
                        </div>
                    </section>

                    <section class="dl-col" data-col="1">
                        <div class="flex items-center justify-between mb-1">
                            <span class="bujo-section-label">Time Blocks</span>
                            <span class="bujo-checklist-meta">06:00 – 23:00</span>
                        </div>
                        <div id="dlTimelineWrap" class="tb-scroll">
                            <div id="dlTimeline" class="tb-canvas"></div>
                            <div id="dlDropInd" class="dl-drop-indicator" hidden></div>
                        </div>
                    </section>

                    <section class="dl-col" data-col="2">
                        <div class="flex items-center justify-between mb-1">
                            <span class="bujo-section-label">Routines</span>
                            <span class="bujo-checklist-meta">Drag to plan</span>
                        </div>
                        <div id="dlRoutineList" class="dl-list"></div>
                    </section>
                </div>
            </div>
        </div>
    `;

    const q = (sel) => body.querySelector(sel);

    function syncComposerActions() {
        const input = q('#dlQuickInput');
        const openBtn = q('#dlOpenTaskBtn');
        if (!input || !openBtn) return;
        const hasText = input.value.trim().length > 0;
        openBtn.disabled = !hasText;
        openBtn.setAttribute('aria-disabled', String(!hasText));
        openBtn.classList.toggle('is-disabled', !hasText);
    }

    function renderPresetsDrawer() {
        const drawer = q('#dlPresetsDrawer');
        const toggle = q('#dlPresetsToggle');
        const badge = q('#dlPresetCountBadge');
        const commitPresetsBtn = q('#dlAddPresetsToListBtn');
        const listEl = q('#dlPresetsList');
        if (!drawer || !toggle || !listEl) return;

        toggle.setAttribute('aria-expanded', String(presetsDrawerOpen));
        drawer.hidden = !presetsDrawerOpen;

        const count = selectedPresetIds.size;
        if (badge) {
            badge.hidden = count === 0;
            badge.textContent = String(count);
        }
        if (commitPresetsBtn) {
            commitPresetsBtn.disabled = count === 0;
            commitPresetsBtn.setAttribute('aria-disabled', String(count === 0));
            commitPresetsBtn.classList.toggle('is-disabled', count === 0);
            commitPresetsBtn.textContent = count > 0 ? `Add to task list (${count})` : 'Add to task list';
        }

        listEl.innerHTML = presets.length
            ? presets.map((p) => {
                const isSelected = selectedPresetIds.has(p.id);
                return `
                    <div class="dl-preset-row ${isSelected ? 'is-selected' : ''}">
                        <div class="dl-preset-meta">
                            <span class="dl-preset-title">${escapeHtml(p.title)}</span>
                            <span class="dl-preset-sub">${formatDuration(p.durationMin)}</span>
                        </div>
                        <button type="button" class="dl-preset-plus ${isSelected ? 'is-selected' : ''}" data-preset-toggle="${p.id}" aria-pressed="${isSelected}" aria-label="${isSelected ? 'Deselect' : 'Select'} ${escapeHtml(p.title)}">
                            ${isSelected ? '✓' : '+'}
                        </button>
                    </div>
                `;
            }).join('')
            : '<div class="bujo-checklist-meta">No presets saved yet.</div>';
    }

    function setComposerOpen(isOpen) {
        const composer = q('#dlComposer');
        const addOrb = q('#dlAddOrb');
        if (!composer) return;
        composer.classList.toggle('is-open', isOpen);
        addOrb?.setAttribute('aria-expanded', String(isOpen));
        if (!isOpen) {
            presetsDrawerOpen = false;
            renderPresetsDrawer();
            return;
        }
        syncComposerActions();
        renderPresetsDrawer();
        requestAnimationFrame(() => {
            q('#dlQuickInput')?.focus({ preventScroll: true });
        });
    }

    function createTaskEntry(title, type = state.composerType, durationMin = state.composerDuration, isContainer = false) {
        const cleanTitle = String(title || '').trim();
        if (!cleanTitle) return null;
        const entry = {
            id: `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            title: cleanTitle,
            type: normalizeEntryType(type),
            durationMin: Math.max(5, Number(durationMin) || 30),
            status: 'open',
            scheduledStart: null,
            carriedDays: 0,
            isContainer: Boolean(isContainer),
        };
        state.tasks.unshift(entry);
        return entry;
    }

    function openTaskCardForEntry(entry) {
        if (!entry) return;
        if (typeof window.app?.openTaskMorphCard === 'function') {
            window.app.openTaskMorphCard(entry);
            return;
        }
        if (typeof ctx.onOpenTask === 'function') {
            ctx.onOpenTask(entry);
            return;
        }
        const input = q('#dlQuickInput');
        if (input) {
            input.value = entry.title;
            syncComposerActions();
            input.focus();
        }
    }

    function unpauseTaskById(taskId) {
        const t = state.tasks.find((x) => x.id === taskId);
        if (!t) return;
        const pop = ensurePausedPopover();
        const prevScrollTop = pop ? pop.scrollTop : 0;

        pushUndo(`Unpaused "${t.title}"`);
        t.status = 'open';
        t.scheduledStart = null;
        delete t.pausedAt;
        delete t.pausedUntil;
        state.pausedOpen = true;

        saveState();
        render();

        requestAnimationFrame(() => {
            const currentPop = ensurePausedPopover();
            if (currentPop && !currentPop.hidden) {
                currentPop.scrollTop = prevScrollTop;
            }
            positionPausedPopover();
        });
    }

    function ensurePausedPopover() {
        if (pausedPopoverEl) return pausedPopoverEl;
        pausedPopoverEl = document.createElement('div');
        pausedPopoverEl.id = 'dlPausedBody';
        pausedPopoverEl.className = 'dl-paused-popover';
        pausedPopoverEl.hidden = true;

        pausedPopoverEl.addEventListener('touchstart', (ev) => ev.stopPropagation(), { passive: true });
        pausedPopoverEl.addEventListener('touchmove', (ev) => ev.stopPropagation(), { passive: true });
        pausedPopoverEl.addEventListener('pointerdown', (ev) => ev.stopPropagation());
        pausedPopoverEl.addEventListener('click', (ev) => {
            const unpauseBtn = ev.target.closest('[data-unpause-id]');
            if (!unpauseBtn) return;
            ev.stopPropagation();
            unpauseTaskById(unpauseBtn.dataset.unpauseId);
        });

        document.body.appendChild(pausedPopoverEl);
        return pausedPopoverEl;
    }

    function positionPausedPopover() {
        const toggle = q('#dlPausedToggle');
        const pop = ensurePausedPopover();
        if (!toggle || pop.hidden) return;

        const tr = toggle.getBoundingClientRect();
        const pad = 12;
        const width = Math.min(320, window.innerWidth - pad * 2);
        const left = Math.max(pad, Math.min(window.innerWidth - width - pad, tr.right - width));
        const top = Math.min(window.innerHeight * 0.45, tr.bottom + 8);

        pop.style.width = `${width}px`;
        pop.style.left = `${left}px`;
        pop.style.top = `${top}px`;
    }

    function destroyPausedPopover() {
        if (pausedPopoverEl) {
            try { pausedPopoverEl.remove(); } catch {}
            pausedPopoverEl = null;
        }
    }

    function setCol(idx) {
        state.activeCol = Math.max(0, Math.min(2, idx));
        const track = q('#dlTrack');
        const pills = q('.dl-col-pills');
        if (track) {
            track.dataset.activeCol = String(state.activeCol);
            track.style.transform = 'none';
        }
        if (pills) pills.style.setProperty('--dl-col-idx', String(state.activeCol));
        body.querySelectorAll('.dl-col-pill').forEach((b) => {
            const isActive = Number(b.dataset.col) === state.activeCol;
            b.classList.toggle('is-active', isActive);
            b.setAttribute('aria-selected', String(isActive));
        });
        body.querySelectorAll('.dl-col').forEach((col, i) => {
            const colIdx = Number(col.dataset.col ?? i);
            col.classList.toggle('is-active', colIdx === state.activeCol);
        });
        saveState();
    }

    let indicatorSets = { taskDates: new Set(), eventDates: new Set() };

    const dayArch = createDayArchSwitcher({
        getActiveDate: () => state.activeDate || logicalDateKey(),
        getTodayKey: () => logicalDateKey(),
        getDateIndicators: (dateKey) => ({
            hasTask: indicatorSets.taskDates.has(dateKey),
            hasEvent: indicatorSets.eventDates.has(dateKey),
        }),
        onSelectDate: (nextKey) => {
            switchToDate(nextKey);
        },
    });

    function refreshDayArchIndicators(source = state) {
        indicatorSets = buildDateIndicatorSets(source);
        dayArch?.sync();
    }

    refreshDayArchIndicators(state);

    function switchToDate(nextDateKey) {
        if (!nextDateKey || nextDateKey === state.activeDate) return;

        saveState();
        closeMorph();
        hideContainerMovePopover();
        expandedContainerKey = null;
        armedContainerMove = null;
        clearGhost();

        state.activeDate = nextDateKey;
        syncActiveDayFromBucket();
        saveState();
        render();
        dayArch?.sync();
    }

    function renderTaskRow(t) {
        const entryType = normalizeEntryType(t.type);
        const sig = entryType === 'event' ? '○' : entryType === 'note' ? '–' : '•';
        const meta = [
            t.isContainer ? 'Backdrop' : '',
            formatDuration(t.durationMin),
            t.carriedDays ? `↳${t.carriedDays}d` : '',
        ].filter(Boolean).join(' · ');
        return `
            <div class="bujo-checklist-row task-row dl-row dl-type-${entryType} ${t.status === 'done' ? 'is-done' : ''}" data-type="${entryType}">
                <button type="button" class="dl-drag-handle dl-handle" data-drag-kind="task" data-drag-id="${t.id}" aria-label="Drag task">⋮⋮</button>
                <button type="button" class="dl-check-btn ${t.status === 'done' ? 'is-done' : ''}" data-toggle-id="${t.id}" aria-label="Toggle done">${t.status === 'done' ? '✓' : ''}</button>
                <span class="bujo-sig">${sig}</span>
                <span class="dl-row-title task-title text-sm font-medium">${escapeHtml(t.title)}</span>
                <button type="button" class="dl-focus-btn" data-focus-id="${t.id}" title="Start focus timer" aria-label="Start focus timer">${FOCUS_ICON_SVG}</button>
                <span class="bujo-checklist-meta">${t.scheduledStart != null ? minToTime(t.scheduledStart) : meta}</span>
            </div>
        `;
    }

    function render() {
        const hiddenStatuses = new Set(['someday', 'paused', 'rescheduled']);
        refreshDayArchIndicators(state);
        const unscheduled = state.tasks.filter((t) => t.scheduledStart == null && !hiddenStatuses.has(t.status));
        const scheduled = state.tasks
            .filter((t) => t.scheduledStart != null && !hiddenStatuses.has(t.status))
            .sort((a, b) => a.scheduledStart - b.scheduledStart);
        const paused = state.tasks.filter((t) => t.status === 'paused');

        let queue = unscheduled.filter((t) => (state.filter === 'all' ? true : t.status === state.filter));
        if (state.sort === 'duration') queue = [...queue].sort((a, b) => b.durationMin - a.durationMin);
        if (state.sort === 'newest') queue = [...queue].reverse();

        q('#dlTaskList').innerHTML = queue.length
            ? queue.map(renderTaskRow).join('')
            : '<div class="bujo-checklist-meta" style="padding:8px 2px;">No tasks here.</div>';

        const schedCard = q('#dlSchedCard');
        const schedLabel = q('#dlSchedLabel');
        const schedToggle = q('#dlSchedToggle');
        const schedBody = q('#dlSchedBody');
        if (schedLabel) schedLabel.textContent = `Scheduled (${scheduled.length})`;
        if (schedToggle && schedBody) {
            const isCollapsed = !state.scheduledOpen;
            schedCard?.setAttribute('data-collapsed', String(isCollapsed));
            schedCard?.classList.toggle('is-collapsed', isCollapsed);
            schedToggle.setAttribute('aria-expanded', String(state.scheduledOpen));
            schedBody.hidden = isCollapsed;
            schedBody.innerHTML = state.scheduledOpen ? scheduled.map(renderTaskRow).join('') : '';
        }

        const pausedLabel = q('#dlPausedLabel');
        const pausedToggle = q('#dlPausedToggle');
        const pausedBody = ensurePausedPopover();
        const pausedWrap = q('#dlPausedWrap');
        if (pausedLabel) pausedLabel.textContent = `Paused · ${paused.length}`;
        if (pausedToggle && pausedBody) {
            pausedToggle.setAttribute('aria-expanded', String(state.pausedOpen));
            pausedWrap?.classList.toggle('is-open', Boolean(state.pausedOpen));
            pausedBody.hidden = !state.pausedOpen;
            pausedBody.innerHTML = paused.length
                ? paused.map((t) => {
                    const entryType = normalizeEntryType(t.type);
                    const sig = entryType === 'event' ? '○' : entryType === 'note' ? '–' : '•';
                    return `
                        <div class="bujo-checklist-row task-row dl-row dl-type-${entryType} is-paused" data-type="${entryType}">
                            <span class="bujo-sig">${sig}</span>
                            <span class="dl-row-title task-title text-sm font-medium">${escapeHtml(t.title)}</span>
                            <button type="button" class="dl-unpause-btn" data-unpause-id="${t.id}">Unpause</button>
                        </div>
                    `;
                }).join('')
                : '<div class="bujo-checklist-meta" style="padding:8px 2px;">No paused tasks.</div>';
            if (state.pausedOpen) requestAnimationFrame(positionPausedPopover);
        }

        const hoursHtml = [];
        for (let h = START_HOUR; h <= END_HOUR; h++) {
            hoursHtml.push(`
                <div class="tb-hour-row">
                    <span class="tb-hour-label">${String(h).padStart(2, '0')}:00</span>
                    <div class="tb-hour-line"></div>
                </div>
            `);
        }

        const blocks = [
            ...scheduled.map((t) => ({
                id: t.id,
                kind: 'task',
                entryType: normalizeEntryType(t.type),
                title: t.title,
                done: t.status === 'done',
                isContainer: Boolean(t.isContainer),
                start: t.scheduledStart,
                dur: t.durationMin || 30,
            })),
            ...state.routineBlocks.map((b) => ({
                id: b.id,
                kind: 'routine',
                entryType: 'routine',
                title: b.title,
                done: false,
                isContainer: false,
                start: b.start,
                dur: b.durationMin || 30,
            })),
        ];

        const blocksHtml = blocks.map((b) => {
            const top = ((b.start - START_HOUR * 60) / 60) * HOUR_PX;
            const height = Math.max(30, (b.dur / 60) * HOUR_PX - 2);
            const blockKind = b.kind === 'task' ? 'task' : 'routine-block';
            const blockKey = `${blockKind}:${b.id}`;
            const isArmed = Boolean(armedContainerMove && armedContainerMove.key === blockKey);
            const isExpanded = Boolean(b.isContainer && expandedContainerKey === blockKey);

            return `
                <div
                    class="tb-block-card dl-block is-${b.entryType} dl-type-${b.entryType} ${b.done ? 'is-done' : ''} ${b.isContainer ? 'is-slot-container' : ''} ${isArmed ? 'is-move-armed' : ''} ${isExpanded ? 'is-spine-expanded' : ''}"
                    data-block-key="${blockKey}"
                    data-base-top="${top}"
                    data-start="${b.start}"
                    data-dur="${b.dur}"
                    style="top:${top}px;height:${height}px;"
                >
                    ${b.isContainer ? `
                        ${isArmed ? `
                            <button
                                type="button"
                                class="dl-container-left-grip is-armed"
                                data-drag-kind="${blockKind}"
                                data-drag-id="${b.id}"
                                data-container-drag-key="${blockKey}"
                                aria-label="Drag container to new time"
                                title="Drag to new time"
                            >⋮⋮</button>
                        ` : ''}
                        <div
                            class="dl-container-spine"
                            data-container-spine-key="${blockKey}"
                            role="button"
                            tabindex="0"
                            aria-expanded="${isExpanded ? 'true' : 'false'}"
                        >
                            <div class="dl-container-spine-head">
                                <span class="dl-container-spine-title">${escapeHtml(b.title)}</span>
                                ${isExpanded ? `<button type="button" class="dl-spine-btn" style="width:auto;padding:2px 6px;" data-container-action="collapse">×</button>` : ''}
                            </div>
                            <div class="dl-container-spine-controls">
                                <button
                                    type="button"
                                    class="dl-spine-btn ${isArmed && armedContainerMove?.mode === 'block' ? 'is-active' : ''}"
                                    data-container-action="arm-block"
                                    data-block-key="${blockKey}"
                                >Move: Block only</button>
                                <button
                                    type="button"
                                    class="dl-spine-btn ${isArmed && armedContainerMove?.mode === 'with-contents' ? 'is-active' : ''}"
                                    data-container-action="arm-with-contents"
                                    data-block-key="${blockKey}"
                                >Move: Block + tasks</button>
                                <div class="dl-spine-dur-row">
                                    <button type="button" class="dl-spine-btn" data-container-action="dur-delta" data-block-key="${blockKey}" data-delta="-30">-30m</button>
                                    <button type="button" class="dl-spine-btn" data-container-action="dur-delta" data-block-key="${blockKey}" data-delta="30">+30m</button>
                                </div>
                                <button
                                    type="button"
                                    class="dl-spine-btn"
                                    data-container-action="remove"
                                    data-block-key="${blockKey}"
                                >Remove</button>
                            </div>
                        </div>
                    ` : `
                        <div class="flex items-center justify-between gap-2">
                            <div class="flex items-center gap-1.5 min-w-0">
                                <button type="button" class="dl-drag-handle dl-block-handle" data-drag-kind="${blockKind}" data-drag-id="${b.id}" aria-label="Move block">⋮⋮</button>
                                <span class="tb-block-title truncate">${escapeHtml(b.title)}</span>
                            </div>
                            <button type="button" class="dl-block-remove" data-unblock-kind="${b.kind}" data-unblock-id="${b.id}" aria-label="Remove">×</button>
                        </div>
                        <div class="tb-block-meta">${minToTime(b.start)} – ${minToTime(b.start + b.dur)} · ${formatDuration(b.dur)}</div>
                    `}
                </div>
            `;
        }).join('');

        const timelineEl = q('#dlTimeline');
        if (timelineEl) {
            timelineEl.classList.toggle('has-slot-container', blocks.some((b) => b.isContainer));
            timelineEl.innerHTML = hoursHtml.join('') + blocksHtml;

            if (expandedContainerKey) {
                const expBlock = blocks.find((b) => `${b.kind === 'task' ? 'task' : 'routine-block'}:${b.id}` === expandedContainerKey);
                if (expBlock) {
                    const expStart = expBlock.start;
                    const expEnd = expBlock.start + expBlock.dur;
                    timelineEl.querySelectorAll('.tb-block-card:not(.is-slot-container)').forEach((card) => {
                        const s = Number(card.dataset.start);
                        const d = Number(card.dataset.dur);
                        const overlaps = s < expEnd && s + d > expStart;
                        card.classList.toggle('is-compressed-for-spine', overlaps);
                    });
                }
            }
        }

        q('#dlRoutineList').innerHTML = state.routines.map((r) => {
            const placed = state.routineBlocks.find((b) => b.routineId === r.id);
            const itemCount = Array.isArray(r.items) ? r.items.length : 0;
            const meta = placed
                ? minToTime(placed.start)
                : itemCount
                    ? `${formatDuration(r.durationMin)} · ${itemCount} items`
                    : formatDuration(r.durationMin);
            return `
                <div class="bujo-checklist-row dl-row dl-type-routine is-routine-row" data-type="routine">
                    <button type="button" class="dl-drag-handle dl-handle" data-drag-kind="routine" data-drag-id="${r.id}" aria-label="Drag routine">⋮⋮</button>
                    <span class="dl-row-title task-title text-sm font-medium">${escapeHtml(r.title)}</span>
                    <span class="bujo-checklist-meta">${meta}</span>
                </div>
            `;
        }).join('');

        setCol(state.activeCol);
        syncScoopedRowClasses();
        syncComposerActions();
        renderPresetsDrawer();
        syncMorphTimeline();
        dayArch?.sync();

        if (containerMoveMenuKey) {
            requestAnimationFrame(() => positionContainerMovePopover(containerMoveMenuKey));
        }

        const activeDateKey = state.activeDate || logicalDateKey();
        const headingText = formatSpreadDateHeading(activeDateKey);
        if (typeof setHeaderValue === 'function') {
            setHeaderValue(headingText);
        } else {
            const headerRoot = el.closest('.spread-shell') || el.parentElement || document;
            const spreadHeading =
                el.querySelector('.spread-header__date, .spread-header__title') ||
                headerRoot.querySelector('.spread-header__date, .spread-header__title');
            if (spreadHeading) spreadHeading.textContent = headingText;
        }
    }

    function getPreviewRoots() {
        const roots = [body];
        if (morphCardEl && !morphCardEl.hidden && morphKind === 'blocks') {
            roots.push(morphCardEl);
        }
        return roots;
    }

    function clearLivePreview() {
        for (const root of getPreviewRoots()) {
            root.querySelectorAll('.dl-block').forEach((node) => {
                node.classList.remove('is-live-moving', 'is-preview-bumped');
                node.style.transform = '';
                const baseTop = Number(node.dataset.baseTop);
                if (!Number.isNaN(baseTop)) node.style.top = `${baseTop}px`;
            });
        }
    }

    function applyLivePreview(plan, clientY, targetTimelineEl = null) {
        clearLivePreview();
        if (!drag || !plan) return;

        const root = targetTimelineEl || q('#dlTimeline');
        if (!root) return;

        const isExistingBlock = drag.kind === 'routine-block' || (drag.kind === 'task' && drag.item.scheduledStart != null);
        if (isExistingBlock) {
            const movingKey = `${drag.kind}:${drag.id}`;
            const movingEl = root.querySelector(`[data-block-key="${movingKey}"]`);
            if (movingEl) {
                movingEl.classList.add('is-live-moving');
                movingEl.style.transform = '';
            }
        }

        for (const [key, nextStart] of plan.shifts.entries()) {
            const node = root.querySelector(`[data-block-key="${key}"]`);
            if (!node) continue;
            const bumpedTop = ((nextStart - START_HOUR * 60) / 60) * HOUR_PX;
            node.classList.add('is-preview-bumped');
            node.style.top = `${bumpedTop}px`;
        }
    }

    function tickAutoScroll() {
        if (!drag || !lastPointer) {
            scrollRaf = null;
            return;
        }

        const morphActive = Boolean(morphCardEl && !morphCardEl.hidden && morphKind === 'blocks');
        const tlWrap = morphActive ? morphCardEl.querySelector('#dlMorphTimelineWrap') : q('#dlTimelineWrap');
        if (tlWrap && (morphActive || state.activeCol === 1)) {
            const rect = tlWrap.getBoundingClientRect();
            const zone = 48;
            let delta = 0;
            if (lastPointer.clientY < rect.top + zone && lastPointer.clientY > rect.top - 24) {
                delta = -8;
            } else if (lastPointer.clientY > rect.bottom - zone && lastPointer.clientY < rect.bottom + 24) {
                delta = 8;
            }
            if (delta !== 0) {
                tlWrap.scrollTop += delta;
            }
        }

        const tasksScroll = q('#dlTasksScroll');
        if (tasksScroll && !morphActive && state.activeCol === 0 && drag.kind === 'task') {
            const tr = tasksScroll.getBoundingClientRect();
            const zone = 44;
            let delta = 0;
            if (lastPointer.clientY < tr.top + zone && lastPointer.clientY > tr.top - 20) {
                delta = -9;
            } else if (lastPointer.clientY > tr.bottom - zone && lastPointer.clientY < tr.bottom + 20) {
                delta = 9;
            }
            if (delta !== 0) {
                const prev = tasksScroll.scrollTop;
                tasksScroll.scrollTop = prev + delta;
                if (tasksScroll.scrollTop !== prev) {
                    stopScoopDwell();
                    lastScoopSample = null;
                }
            }
        }

        scrollRaf = requestAnimationFrame(tickAutoScroll);
    }

    function beginDrag(e, kind, id) {
        const handle = e.target?.closest?.('[data-drag-kind]');
        if (!handle) return;

        let item = null;
        if (kind === 'task') item = state.tasks.find((t) => t.id === id);
        else if (kind === 'routine') item = state.routines.find((r) => r.id === id);
        else if (kind === 'routine-block') item = state.routineBlocks.find((b) => b.id === id);
        if (!item) return;

        const blockKey = `${kind}:${id}`;
        if (kind === 'task' && item.isContainer && item.scheduledStart != null) {
            if (!armedContainerMove || armedContainerMove.key !== blockKey) return;
        }

        hideContainerMovePopover();

        if (e.pointerType !== 'touch' || e.cancelable) {
            e.preventDefault();
        }
        e.stopPropagation?.();
        clearMorphReturnTimer();
        pendingBatchIds = null;
        clearGhost();
        if (kind === 'task' && !item.isContainer) {
            edgeDock.setContext({ count: 1, payload: [item] });
        }
        clearLeftDwell();
        stopAutoScroll();

        try {
            handle.setPointerCapture?.(e.pointerId);
        } catch {}
        q('.dl-shell')?.classList.add('is-dragging');

        const durationMin = item.durationMin || 30;
        const entryType = kind === 'routine' || kind === 'routine-block' ? 'routine' : normalizeEntryType(item.type);
        const isExistingBlock = kind === 'routine-block' || (kind === 'task' && item.scheduledStart != null);
        const containerMoveMode = armedContainerMove && armedContainerMove.key === blockKey
            ? armedContainerMove.mode
            : null;
        const origStart = kind === 'task' ? item.scheduledStart : item.start;
        const containedEntries = (isExistingBlock && containerMoveMode === 'with-contents' && origStart != null)
            ? collectContainedEntries(origStart, origStart + durationMin, blockKey)
            : [];

        const sourceRow = handle?.closest('.dl-row, .dl-block') || null;
        const sourceColAttr = handle?.closest('.dl-col')?.dataset.col;
        const sourceCol = sourceColAttr != null ? Number(sourceColAttr) : state.activeCol;
        const sourceRect = sourceRow ? sourceRow.getBoundingClientRect() : null;
        if (sourceRow) {
            sourceRow.classList.add('is-source-lifted');
        }

        const ghost = document.createElement('div');
        ghost.className = `dl-drag-ghost dl-ghost dl-type-${entryType}`;
        ghost.style.left = '0';
        ghost.style.top = '0';
        ghost.style.transform = 'none';
        ghost.style.width = `${sourceRect && sourceRect.width >= 120 ? sourceRect.width : 220}px`;
        ghost.style.height = `${sourceRect && sourceRect.height >= 36 ? sourceRect.height : 42}px`;
        ghost.style.display = 'flex';
        ghost.style.alignItems = 'center';
        ghost.style.justifyContent = 'space-between';
        ghost.style.gap = '8px';

        const defaultTag = isExistingBlock
            ? (containerMoveMode === 'with-contents' ? 'Move + contents' : '→ Tasks / Routines')
            : `${formatDuration(durationMin)} · → Time Blocks`;

        ghost.innerHTML = `
            <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;font-weight:700;">${escapeHtml(item.title)}</span>
            <span class="dl-ghost-tag" style="flex-shrink:0;font-size:11px;font-weight:700;opacity:0.75;">${defaultTag}</span>
        `;

        document.body.appendChild(ghost);
        activeGhost = ghost;

        let offsetX = 24;
        let offsetY = 20;
        if (sourceRect && sourceRect.width >= 20 && sourceRect.height >= 20) {
            offsetX = Math.max(12, Math.min(sourceRect.width - 12, e.clientX - sourceRect.left));
            offsetY = Math.max(12, Math.min(sourceRect.height - 12, e.clientY - sourceRect.top));
        }

        drag = {
            kind,
            id,
            item,
            entryType,
            durationMin,
            isExistingBlock,
            isContainer: Boolean(kind === 'task' && item.isContainer),
            containerMoveMode,
            origStart,
            containedEntries,
            startedFromBlock: isExistingBlock,
            startX: e.clientX,
            sourceCol,
            pointerId: e.pointerId,
            captureEl: handle,
            scoopedIds: [],
            ghost,
            sourceRect,
            offsetX,
            offsetY,
            armed: true,
            dropStartMin: null,
            dropColTarget: null,
            previewPlan: null,
        };
        lastPointer = { clientX: e.clientX, clientY: e.clientY };
        onDragMove(e);
        scrollRaf = requestAnimationFrame(tickAutoScroll);
        window.addEventListener('pointermove', onDragMove, { passive: false });
        window.addEventListener('pointerup', onDragEnd);
        window.addEventListener('pointercancel', onDragEnd);
    }

    function detectColumnDropTarget(clientX, clientY) {
        if (!drag) return null;
        const pills = body.querySelectorAll('.dl-col-pill[data-col="0"], .dl-col-pill[data-col="2"]');
        for (const pill of pills) {
            const r = pill.getBoundingClientRect();
            if (clientX >= r.left - 8 && clientX <= r.right + 8 && clientY >= r.top - 10 && clientY <= r.bottom + 10) {
                const col = Number(pill.dataset.col);
                if (col !== drag.sourceCol) return col;
            }
        }
        return null;
    }

    function clearRoutineDropHighlights() {
        routineDropMode = null;
        routineDropTargetId = null;
        morphCardEl?.querySelectorAll('.dl-routine-zone.is-over, .dl-routine-pick.is-over')
            .forEach((n) => n.classList.remove('is-over'));
    }

    function onDragMove(e) {
        if (!drag) return;
        lastPointer = { clientX: e.clientX, clientY: e.clientY };

        handleDragColDwell(e.clientX, e.clientY);

        const morphActive = Boolean(morphCardEl && !morphCardEl.hidden);
        const isBlocksMorph = morphActive && morphKind === 'blocks';
        const isRoutinesMorph = morphActive && morphKind === 'routines';

        const tlWrap = isBlocksMorph ? morphCardEl.querySelector('#dlMorphTimelineWrap') : q('#dlTimelineWrap');
        const tlCanvas = isBlocksMorph ? morphCardEl.querySelector('#dlMorphTimeline') : q('#dlTimeline');
        const dropInd = isBlocksMorph ? morphCardEl.querySelector('#dlMorphDropInd') : q('#dlDropInd');
        const r = (isBlocksMorph || state.activeCol === 1) ? tlWrap?.getBoundingClientRect() : null;
        const overTimeline = Boolean(
            r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
        );

        let colTarget = overTimeline ? null : detectColumnDropTarget(e.clientX, e.clientY);
        clearRoutineDropHighlights();

        if (isRoutinesMorph && morphCardEl) {
            const mr = morphCardEl.getBoundingClientRect();
            const insideMorph = e.clientX >= mr.left && e.clientX <= mr.right && e.clientY >= mr.top && e.clientY <= mr.bottom;
            if (insideMorph) {
                const hit = document.elementFromPoint(e.clientX, e.clientY);
                const pick = hit?.closest?.('.dl-routine-pick[data-routine-pick-id]');
                const zone = hit?.closest?.('.dl-routine-zone[data-routine-mode]');

                if (pick) {
                    routineDropMode = 'existing';
                    routineDropTargetId = pick.dataset.routinePickId;
                    pick.classList.add('is-over');
                    colTarget = 2;
                } else if (zone) {
                    routineDropMode = zone.dataset.routineMode;
                    routineDropTargetId = null;
                    zone.classList.add('is-over');
                    colTarget = 2;
                }
            }
        }

        drag.dropColTarget = colTarget;

        const timePill = body.querySelector('.dl-col-pill[data-col="1"]');
        const overTimePill = (() => {
            if (!timePill) return false;
            const pr = timePill.getBoundingClientRect();
            return (
                e.clientX >= pr.left - 6 &&
                e.clientX <= pr.right + 6 &&
                e.clientY >= pr.top - 8 &&
                e.clientY <= pr.bottom + 8
            );
        })();
        tlWrap?.classList.toggle('is-drop-armed', Boolean(drag && overTimeline));
        timePill?.classList.toggle('is-drag-over', Boolean(drag && overTimePill));
        body.querySelector('.dl-col-pill[data-col="0"]')?.classList.toggle('is-drag-over', colTarget === 0);
        body.querySelector('.dl-col-pill[data-col="2"]')?.classList.toggle('is-drag-over', colTarget === 2);

        updateHoverScoop(e.clientX, e.clientY);

        if (overTimeline && tlWrap && dropInd) {
            const hPx = Math.max(30, (drag.durationMin / 60) * HOUR_PX);
            const relY = e.clientY - r.top + tlWrap.scrollTop;
            const raw = START_HOUR * 60 + (relY / HOUR_PX) * 60;
            const clampedRaw = Math.max(
                START_HOUR * 60,
                Math.min(END_HOUR * 60 - drag.durationMin, raw)
            );
            const candidate = Math.round(clampedRaw / SNAP_MIN) * SNAP_MIN;
            const snapped = (
                drag.dropStartMin != null &&
                Math.abs(clampedRaw - drag.dropStartMin) < SNAP_MIN * 0.62
            ) ? drag.dropStartMin : candidate;

            drag.dropStartMin = snapped;
            drag.previewPlan = drag.isContainer
                ? null
                : computePlacementPlan(drag.kind, drag.id, snapped, drag.durationMin, drag.isContainer);

            dropInd.hidden = false;
            dropInd.style.top = `${((snapped - START_HOUR * 60) / 60) * HOUR_PX}px`;
            dropInd.style.height = `${hPx}px`;
            dropInd.textContent = `${minToTime(snapped)} – ${minToTime(snapped + drag.durationMin)}`;

            if (drag.ghost) {
                drag.ghost.classList.add('is-morphed-block');
                drag.ghost.style.width = `${Math.max(180, r.width - 58)}px`;
                drag.ghost.style.height = `${hPx}px`;
            }
            if (drag.previewPlan) {
                applyLivePreview(drag.previewPlan, e.clientY, tlCanvas);
            } else {
                clearLivePreview();
            }
        } else {
            drag.dropStartMin = null;
            drag.previewPlan = null;
            if (dropInd) dropInd.hidden = true;
            clearLivePreview();

            if (drag.ghost) {
                drag.ghost.classList.remove('is-morphed-block');
                drag.ghost.style.width = `${drag.sourceRect && drag.sourceRect.width >= 120 ? drag.sourceRect.width : 220}px`;
                drag.ghost.style.height = `${drag.sourceRect && drag.sourceRect.height >= 36 ? drag.sourceRect.height : 42}px`;
            }
        }

        if (drag.ghost) {
            const batchCount = 1 + (drag.scoopedIds?.length || 0);
            const tagEl = drag.ghost.querySelector('.dl-ghost-tag');
            if (tagEl) {
                let baseTag = `${formatDuration(drag.durationMin)} · → Time Blocks`;
                if (overTimeline && drag.dropStartMin != null) {
                    const suffix = drag.containerMoveMode === 'with-contents'
                        ? ` (+${drag.containedEntries?.length || 0})`
                        : '';
                    baseTag = `Slot ${minToTime(drag.dropStartMin)}${suffix}`;
                } else if (isRoutinesMorph && routineDropMode === 'existing' && routineDropTargetId) {
                    const targetRoutine = state.routines.find((rt) => rt.id === routineDropTargetId);
                    baseTag = `→ ${targetRoutine?.title || 'Routine'}`;
                } else if (isRoutinesMorph && routineDropMode === 'new') {
                    baseTag = '→ New routine';
                } else if (colTarget === 0) {
                    baseTag = '→ Tasks';
                } else if (colTarget === 2) {
                    baseTag = drag.kind === 'task' ? '→ Routines' : 'Remove';
                }
                tagEl.textContent = batchCount > 1 ? `${baseTag} · ×${batchCount}` : baseTag;
            }
            const x = overTimeline && r ? r.left + 54 : e.clientX - drag.offsetX;
            const y = e.clientY - drag.offsetY;
            const liftTransform = overTimeline ? 'scale(1)' : 'scale(0.8) rotate(-0.75deg)';
            drag.ghost.style.transform = `translate3d(${x}px,${y}px,0) ${liftTransform}`;
        }

        const inLeft = e.clientX < EDGE_PX;
        q('#dlEdgeLeft')?.classList.toggle('is-active', inLeft && drag.sourceCol === 0 && drag.kind === 'task');

        const canMigrateLeft = drag.kind === 'task' && drag.sourceCol === 0 && state.activeCol === 0 && !drag.isContainer;
        if (canMigrateLeft) {
            const batch = getDraggedBatch();
            pendingBatchIds = batch.map((t) => t.id);
            edgeDock.setContext({ count: batch.length, payload: batch });
            const { isOpen, dockRect } = edgeDock.updateDrag(e.clientX, e.clientY, batch);
            drag.ghost?.classList.toggle('is-over-dock', isOpen && e.clientX <= dockRect.right + 12);
            if (isOpen) {
                clearLeftDwell();
                return;
            }
        } else if (edgeDockOpen) {
            edgeDock.cancel();
        }

        clearLeftDwell();
    }

    function onDragEnd() {
        const activeMorphKind = morphCardEl && !morphCardEl.hidden ? morphKind : null;
        const activeRoutineMode = routineDropMode;
        const activeRoutineTargetId = routineDropTargetId;

        try {
            if (!drag) {
                if (activeMorphKind === 'blocks' || activeMorphKind === 'routines') {
                    clearRoutineDropHighlights();
                    closeMorph();
                }
                return;
            }

            stopScoopDwell();
            stopAutoScroll();
            clearLeftDwell();
            clearColHoverDwell();
            clearRoutineDropHighlights();
            q('#dlEdgeLeft')?.classList.remove('is-active');
            q('#dlEdgeRight')?.classList.remove('is-active');
            const dropInd = q('#dlDropInd');
            if (dropInd) dropInd.hidden = true;
            morphCardEl?.querySelector('#dlMorphDropInd')?.setAttribute('hidden', '');
            clearLivePreview();

            const batch = getDraggedBatch();
            const isMultiTask = drag.kind === 'task' && batch.length > 1;

            if (edgeDockOpen) {
                edgeDock.finishDrag();
                return;
            }
            edgeDock.cancel();

            if (activeMorphKind === 'routines' && drag.kind === 'task' && activeRoutineMode) {
                if (activeRoutineMode === 'existing') {
                    const targetRoutine = activeRoutineTargetId
                        ? state.routines.find((r) => r.id === activeRoutineTargetId)
                        : state.routines[0];
                    if (targetRoutine) {
                        const addedMin = batch.reduce((sum, t) => sum + (t.durationMin || 30), 0);
                        pushUndo(
                            isMultiTask
                                ? `Added ${batch.length} tasks to "${targetRoutine.title}"`
                                : `Added "${drag.item.title}" to "${targetRoutine.title}"`
                        );
                        targetRoutine.durationMin = (targetRoutine.durationMin || 30) + addedMin;
                        targetRoutine.items = [
                            ...(targetRoutine.items || []),
                            ...batch.map((t) => ({ id: t.id, title: t.title, durationMin: t.durationMin || 30 })),
                        ];
                        batch.forEach((t) => { t.scheduledStart = null; });
                        armedContainerMove = null;
                        saveState();
                        render();
                        checkDayClear();
                        const followup = morphCardEl?.querySelector('#dlRoutineMorphFollowup');
                        if (followup) {
                            followup.hidden = false;
                            followup.innerHTML = `<div class="bujo-checklist-meta">Added to "${escapeHtml(targetRoutine.title)}"</div>`;
                        }
                        scheduleMorphReturnToTasks(UNDO_MS);
                        return;
                    }
                }

                if (activeRoutineMode === 'new') {
                    const totalMin = batch.reduce((sum, t) => sum + (t.durationMin || 30), 0);
                    const routineTitle = isMultiTask
                        ? `${drag.item.title} +${batch.length - 1}`
                        : drag.item.title;
                    pushUndo(`Created routine "${routineTitle}"`);
                    state.routines.push({
                        id: `r_${Date.now()}`,
                        title: routineTitle,
                        durationMin: totalMin || 30,
                        items: batch.map((t) => ({ id: t.id, title: t.title, durationMin: t.durationMin || 30 })),
                    });
                    batch.forEach((t) => { t.scheduledStart = null; });
                    armedContainerMove = null;
                    saveState();
                    render();
                    checkDayClear();
                    const followup = morphCardEl?.querySelector('#dlRoutineMorphFollowup');
                    if (followup) {
                        followup.hidden = false;
                        followup.innerHTML = `<div class="bujo-checklist-meta">Created "${escapeHtml(routineTitle)}"</div>`;
                    }
                    scheduleMorphReturnToTasks(UNDO_MS);
                    return;
                }
            }

            if (drag.dropColTarget != null) {
                const title = drag.item.title;
                if (drag.dropColTarget === 0) {
                    if (drag.kind === 'task') {
                        pushUndo(isMultiTask ? `Returned ${batch.length} tasks to Tasks` : `Returned "${title}" to Tasks`);
                        batch.forEach((t) => { t.scheduledStart = null; });
                    } else if (drag.kind === 'routine-block') {
                        pushUndo(`Removed "${title}" from timeline`);
                        state.routineBlocks = state.routineBlocks.filter((b) => b.id !== drag.id);
                    }
                } else if (drag.dropColTarget === 2) {
                    if (drag.kind === 'task') {
                        pushUndo(isMultiTask ? `Saved ${batch.length} tasks to Routines` : `Saved "${title}" to Routines`);
                        batch.forEach((t, idx) => {
                            t.scheduledStart = null;
                            state.routines.push({
                                id: `r_${Date.now()}_${idx}`,
                                title: t.title,
                                durationMin: t.durationMin || 30,
                                items: [],
                            });
                        });
                    } else if (drag.kind === 'routine-block') {
                        pushUndo(`Removed "${title}" from timeline`);
                        state.routineBlocks = state.routineBlocks.filter((b) => b.id !== drag.id);
                    }
                }
                armedContainerMove = null;
                saveState();
                render();
                checkDayClear();
                if (activeMorphKind === 'blocks' || activeMorphKind === 'routines') {
                    scheduleMorphReturnToTasks(UNDO_MS);
                }
                return;
            }

            if (drag.dropStartMin != null) {
                const title = drag.item.title;
                const oldStart = drag.origStart;
                if (drag.kind === 'task') {
                    const wasScheduled = drag.item.scheduledStart != null;
                    pushUndo(
                        isMultiTask
                            ? `Scheduled ${batch.length} tasks → ${minToTime(drag.dropStartMin)}`
                            : wasScheduled
                                ? `Moved "${title}" → ${minToTime(drag.dropStartMin)}`
                                : `Scheduled "${title}" → ${minToTime(drag.dropStartMin)}`
                    );

                    let cursorMin = drag.dropStartMin;
                    let totalBumped = 0;
                    batch.forEach((t) => {
                        const dur = t.durationMin || 30;
                        const { startMin, bumpedCount } = applyPlacementWithBump('task', t.id, cursorMin, dur);
                        totalBumped += bumpedCount;
                        cursorMin = snapMin(startMin + dur);
                    });

                    if (drag.isContainer && drag.containerMoveMode === 'with-contents' && oldStart != null && drag.containedEntries?.length) {
                        const deltaMin = drag.item.scheduledStart - oldStart;
                        const maxEnd = END_HOUR * 60;
                        for (const entry of drag.containedEntries) {
                            const nextStart = Math.max(START_HOUR * 60, Math.min(maxEnd - entry.dur, entry.origStart + deltaMin));
                            if (entry.kind === 'task') {
                                const t = state.tasks.find((x) => x.id === entry.id);
                                if (t) t.scheduledStart = nextStart;
                            } else if (entry.kind === 'routine-block') {
                                const b = state.routineBlocks.find((x) => x.id === entry.id);
                                if (b) b.start = nextStart;
                            }
                        }
                    }

                    if (totalBumped > 0) {
                        notifyDock(
                            'celebrate',
                            isMultiTask
                                ? `Scheduled ${batch.length} tasks · bumped ${totalBumped} block${totalBumped === 1 ? '' : 's'}`
                                : `Moved "${title}" · bumped ${totalBumped} block${totalBumped === 1 ? '' : 's'}`
                        );
                    }
                } else if (drag.kind === 'routine-block') {
                    pushUndo(`Moved "${title}" → ${minToTime(drag.dropStartMin)}`);
                    const { bumpedCount } = applyPlacementWithBump('routine-block', drag.id, drag.dropStartMin, drag.durationMin);
                    if (bumpedCount > 0) {
                        notifyDock('celebrate', `Moved "${title}" · bumped ${bumpedCount} block${bumpedCount === 1 ? '' : 's'}`);
                    }
                } else {
                    pushUndo(`Scheduled "${title}" → ${minToTime(drag.dropStartMin)}`);
                    const newId = `rb_${Date.now()}`;
                    state.routineBlocks.push({
                        id: newId,
                        routineId: drag.item.id,
                        title,
                        start: drag.dropStartMin,
                        durationMin: drag.durationMin,
                    });
                    const { bumpedCount } = applyPlacementWithBump('routine-block', newId, drag.dropStartMin, drag.durationMin);
                    if (bumpedCount > 0) {
                        notifyDock('celebrate', `Anchored "${title}" · bumped ${bumpedCount} block${bumpedCount === 1 ? '' : 's'}`);
                    }
                }

                armedContainerMove = null;
                saveState();
                render();
                if (drag.kind === 'task') checkDayClear();

                if (activeMorphKind === 'blocks') {
                    if (morphBackdropEl) {
                        morphBackdropEl.classList.remove('is-passthrough');
                        morphBackdropEl.classList.add('is-open');
                    }
                    scheduleMorphReturnToTasks(UNDO_MS);
                } else if (activeMorphKind === 'routines') {
                    scheduleMorphReturnToTasks(UNDO_MS);
                }
                return;
            }

            if (activeMorphKind === 'blocks' || activeMorphKind === 'routines') {
                clearMorphReturnTimer();
                closeMorph();
            }
        } finally {
            q('.dl-shell')?.classList.remove('is-dragging');
            if (drag?.captureEl && drag.pointerId != null) {
                try {
                    drag.captureEl.releasePointerCapture?.(drag.pointerId);
                } catch {}
            }
            pendingBatchIds = null;
            clearGhost();
            drag = null;
            lastPointer = null;
            window.removeEventListener('pointermove', onDragMove, { passive: false });
            window.removeEventListener('pointerup', onDragEnd);
            window.removeEventListener('pointercancel', onDragEnd);
        }
    }

    const composer = q('#dlComposer');
    const addOrb = q('#dlAddOrb');
    if (addOrb && composer) {
        addOrb.onclick = () => {
            const nextOpen = !composer.classList.contains('is-open');
            setComposerOpen(nextOpen);
        };
    }

    const quickInput = q('#dlQuickInput');
    if (quickInput) {
        quickInput.addEventListener('input', syncComposerActions);
        quickInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                q('#dlCommitBtn')?.click();
            } else if (e.key === 'Escape') {
                setComposerOpen(false);
            }
        });
    }

    const presetsToggle = q('#dlPresetsToggle');
    if (presetsToggle) {
        presetsToggle.onclick = () => {
            presetsDrawerOpen = !presetsDrawerOpen;
            renderPresetsDrawer();
        };
    }

    const presetsListEl = q('#dlPresetsList');
    if (presetsListEl) {
        presetsListEl.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-preset-toggle]');
            if (!btn) return;
            const id = btn.dataset.presetToggle;
            if (selectedPresetIds.has(id)) selectedPresetIds.delete(id);
            else selectedPresetIds.add(id);
            renderPresetsDrawer();
        });
    }

    const addPresetsBtn = q('#dlAddPresetsToListBtn');
    if (addPresetsBtn) {
        addPresetsBtn.onclick = () => {
            if (!selectedPresetIds.size) return;
            const chosen = presets.filter((p) => selectedPresetIds.has(p.id));
            if (!chosen.length) return;
            pushUndo(chosen.length === 1 ? `Added "${chosen[0].title}"` : `Added ${chosen.length} preset tasks`);
            chosen.forEach((p) => createTaskEntry(p.title, p.type, p.durationMin, false));
            selectedPresetIds.clear();
            presetsDrawerOpen = false;
            setComposerOpen(false);
            saveState();
            render();
        };
    }

    const savePresetBtn = q('#dlSavePresetBtn');
    if (savePresetBtn) {
        savePresetBtn.onclick = () => {
            const inp = q('#dlNewPresetInput');
            const title = inp?.value.trim();
            if (!title) return;
            const newPreset = {
                id: `p_${Date.now()}`,
                title,
                type: state.composerType,
                durationMin: state.composerDuration,
            };
            presets.unshift(newPreset);
            selectedPresetIds.add(newPreset.id);
            savePresets(presets);
            if (inp) inp.value = '';
            renderPresetsDrawer();
        };
    }

    q('#dlTypeRow')?.querySelectorAll('[data-type]').forEach((b) => {
        b.onclick = () => {
            state.composerType = b.dataset.type;
            q('#dlTypeRow')?.querySelectorAll('.dl-chip').forEach((c) => c.classList.toggle('is-active', c === b));
        };
    });
    q('#dlDurRow')?.querySelectorAll('[data-dur]').forEach((b) => {
        b.onclick = () => {
            state.composerDuration = Number(b.dataset.dur);
            q('#dlDurRow')?.querySelectorAll('.dl-chip').forEach((c) => c.classList.toggle('is-active', c === b));
        };
    });

    const openTaskBtn = q('#dlOpenTaskBtn');
    if (openTaskBtn) {
        openTaskBtn.onclick = () => {
            const input = q('#dlQuickInput');
            const containerCheck = q('#dlContainerCheck');
            const title = input?.value.trim();
            if (!title) return;
            const isContainer = Boolean(containerCheck?.checked);
            pushUndo(`Added "${title}"`);
            const entry = createTaskEntry(title, state.composerType, state.composerDuration, isContainer);
            if (input) input.value = '';
            if (containerCheck) containerCheck.checked = false;
            syncComposerActions();
            setComposerOpen(false);
            saveState();
            render();
            openTaskCardForEntry(entry);
        };
    }

    const commitBtn = q('#dlCommitBtn');
    if (commitBtn) {
        commitBtn.onclick = () => {
            const input = q('#dlQuickInput');
            const containerCheck = q('#dlContainerCheck');
            const title = input?.value.trim();
            if (!title) return;
            const isContainer = Boolean(containerCheck?.checked);
            pushUndo(`Added "${title}"`);
            createTaskEntry(title, state.composerType, state.composerDuration, isContainer);
            if (input) input.value = '';
            if (containerCheck) containerCheck.checked = false;
            syncComposerActions();
            setComposerOpen(false);
            saveState();
            render();
        };
    }

    q('#dlFilterRow')?.querySelectorAll('[data-filter]').forEach((b) => {
        b.onclick = () => {
            state.filter = b.dataset.filter;
            q('#dlFilterRow')?.querySelectorAll('.dl-chip').forEach((c) => c.classList.toggle('is-active', c === b));
            saveState();
            render();
        };
    });
    const sortSelect = q('#dlSortSelect');
    if (sortSelect) {
        sortSelect.onchange = (e) => {
            state.sort = e.target.value;
            saveState();
            render();
        };
    }
    const schedToggle = q('#dlSchedToggle');
    if (schedToggle) {
        schedToggle.onclick = () => {
            state.scheduledOpen = !state.scheduledOpen;
            saveState();
            render();
        };
    }
    const pausedToggle = q('#dlPausedToggle');
    if (pausedToggle) {
        pausedToggle.onclick = () => {
            state.pausedOpen = !state.pausedOpen;
            saveState();
            render();
        };
    }
    body.querySelectorAll('.dl-col-pill').forEach((b) => {
        b.addEventListener('click', (e) => {
            if (e.target.closest('[data-dl-task-plus]')) return;
            setCol(Number(b.dataset.col));
        });
    });

    const onResize = () => {
        setCol(state.activeCol);
        if (state.pausedOpen) requestAnimationFrame(positionPausedPopover);
        if (containerMoveMenuKey) requestAnimationFrame(() => positionContainerMovePopover(containerMoveMenuKey));
        if (morphCardEl && !morphCardEl.hidden && morphKind) {
            applyMorphBounds(computeMorphBounds(morphKind));
        }
    };

    const onDocumentClick = (e) => {
        if (state.pausedOpen && !e.target.closest('#dlPausedWrap, #dlPausedBody')) {
            state.pausedOpen = false;
            saveState();
            render();
        }
        if (containerMoveMenuKey && !e.target.closest('[data-container-move-key], #dlContainerMovePopover')) {
            hideContainerMovePopover();
        }
    };

    window.addEventListener('resize', onResize);
    document.addEventListener('click', onDocumentClick);

    const onBodyClick = (e) => {
        const containerActionBtn = e.target.closest('[data-container-action]');
        if (containerActionBtn) {
            e.preventDefault();
            e.stopPropagation();
            const action = containerActionBtn.dataset.containerAction;
            const key = containerActionBtn.dataset.blockKey || expandedContainerKey;

            if (action === 'collapse') {
                expandedContainerKey = null;
                render();
                return;
            }
            if (action === 'arm-block' && key) {
                const [kind, id] = key.split(':');
                armedContainerMove = (armedContainerMove?.key === key && armedContainerMove?.mode === 'block')
                    ? null
                    : { key, kind, id, mode: 'block' };
                render();
                return;
            }
            if (action === 'arm-with-contents' && key) {
                const [kind, id] = key.split(':');
                armedContainerMove = (armedContainerMove?.key === key && armedContainerMove?.mode === 'with-contents')
                    ? null
                    : { key, kind, id, mode: 'with-contents' };
                render();
                return;
            }
            if (action === 'dur-delta' && key) {
                const [kind, id] = key.split(':');
                const delta = Number(containerActionBtn.dataset.delta) || 0;
                if (kind === 'task') {
                    const t = state.tasks.find((x) => x.id === id);
                    if (t) t.durationMin = Math.max(30, (t.durationMin || 30) + delta);
                } else if (kind === 'routine-block') {
                    const b = state.routineBlocks.find((x) => x.id === id);
                    if (b) b.durationMin = Math.max(30, (b.durationMin || 30) + delta);
                }
                saveState();
                render();
                return;
            }
            if (action === 'remove' && key) {
                const [kind, id] = key.split(':');
                expandedContainerKey = null;
                armedContainerMove = null;
                if (containerMoveMenuKey === key) hideContainerMovePopover();

                pushUndo('Removed from timeline');
                if (kind === 'task') {
                    const t = state.tasks.find((x) => String(x.id) === String(id));
                    if (t) {
                        t.scheduledStart = null;
                        state.acknowledgedIds = (state.acknowledgedIds || []).filter((ackId) => String(ackId) !== String(id));
                    }
                } else if (kind === 'routine-block') {
                    state.routineBlocks = state.routineBlocks.filter((b) => String(b.id) !== String(id));
                }
                saveState();
                render();
                return;
            }
        }

        const spineEl = e.target.closest('[data-container-spine-key]');
        if (spineEl) {
            e.preventDefault();
            e.stopPropagation();
            const key = spineEl.dataset.containerSpineKey;
            expandedContainerKey = expandedContainerKey === key ? null : key;
            if (!expandedContainerKey) armedContainerMove = null;
            render();
            return;
        }

        const taskPlusBtn = e.target.closest('[data-dl-task-plus]');
        if (taskPlusBtn) {
            e.stopPropagation();
            if (state.activeCol !== 0) setCol(0);
            openMorph('tasks', 0);
            return;
        }

        const focusBtn = e.target.closest('[data-focus-id]');
        if (focusBtn) {
            e.stopPropagation();
            const taskId = focusBtn.dataset.focusId;
            const t = state.tasks.find((x) => x.id === taskId);
            if (!t) return;
            startTaskFocus(t, focusBtn.closest('.dl-row'));
            return;
        }

        const unpauseBtn = e.target.closest('[data-unpause-id]');
        if (unpauseBtn) {
            e.stopPropagation();
            unpauseTaskById(unpauseBtn.dataset.unpauseId);
            return;
        }

        if (state.pausedOpen && !e.target.closest('#dlPausedWrap, #dlPausedBody')) {
            state.pausedOpen = false;
            saveState();
            render();
            return;
        }

        const toggleBtn = e.target.closest('[data-toggle-id]');
        if (toggleBtn) {
            const t = state.tasks.find((x) => x.id === toggleBtn.dataset.toggleId);
            if (!t) return;
            const nextDone = t.status !== 'done';
            pushUndo(nextDone ? 'Completed task' : 'Reopened task');
            t.status = nextDone ? 'done' : 'open';
            saveState();
            render();
            if (nextDone) checkDayClear();
            return;
        }

        const unblockBtn = e.target.closest('[data-unblock-id]');
        if (unblockBtn) {
            e.preventDefault();
            e.stopPropagation();
            const kind = unblockBtn.dataset.unblockKind;
            const id = unblockBtn.dataset.unblockId;
            const key = `${kind === 'task' ? 'task' : 'routine-block'}:${id}`;

            if (expandedContainerKey === key) expandedContainerKey = null;
            if (armedContainerMove?.key === key) armedContainerMove = null;
            if (containerMoveMenuKey === key) hideContainerMovePopover();

            pushUndo('Removed from timeline');
            if (kind === 'task') {
                const t = state.tasks.find((x) => x.id === id);
                if (t) t.scheduledStart = null;
            } else {
                state.routineBlocks = state.routineBlocks.filter((b) => b.id !== id);
            }
            saveState();
            render();
            return;
        }
    };

    const onBodyPointerDown = (e) => {
        const containerDrag = e.target.closest('[data-container-drag-key]');
        if (containerDrag) {
            beginDrag(e, 'task', containerDrag.dataset.dragId);
            return;
        }
        if (e.target.closest('[data-unblock-id], [data-toggle-id], [data-unpause-id], [data-focus-id], [data-dl-task-plus], [data-container-action], [data-container-spine-key], [data-container-move-key], #dlContainerMovePopover, #dlPausedWrap, #dlPausedBody')) return;
        const handle = e.target.closest('[data-drag-kind]');
        if (!handle) return;
        beginDrag(e, handle.dataset.dragKind, handle.dataset.dragId);
    };

    body.addEventListener('click', onBodyClick);
    body.addEventListener('pointerdown', onBodyPointerDown);

    render();
    reminderInterval = setInterval(checkUpcomingReminders, 30000);

    return () => {
        stopAutoScroll();
        clearLeftDwell();
        clearColHoverDwell();
        clearMorphReturnTimer();
        clearTimeout(dayClearTimer);
        clearInterval(reminderInterval);
        window.app?.clearDiMorph?.();

        q('.dl-shell')?.classList.remove('is-dragging');
        if (drag?.captureEl && drag.pointerId != null) {
            try {
                drag.captureEl.releasePointerCapture?.(drag.pointerId);
            } catch {}
        }

        pendingBatchIds = null;
        armedContainerMove = null;
        offRouteChange?.();
        edgeDock.destroy();
        destroyPausedPopover();
        destroyContainerMovePopover();
        destroyMorphNodes();
        dayArch?.close();
        dayArch?.destroy();
        clearGhost();
        drag = null;
        lastPointer = null;
        body.removeEventListener('click', onBodyClick);
        body.removeEventListener('pointerdown', onBodyPointerDown);
        document.removeEventListener('click', onDocumentClick);
        window.removeEventListener('pointermove', onDragMove, { passive: false });
        window.removeEventListener('pointerup', onDragEnd);
        window.removeEventListener('pointercancel', onDragEnd);
        window.removeEventListener('resize', onResize);
        releaseScrollLock();
        destroy();
    };
}
