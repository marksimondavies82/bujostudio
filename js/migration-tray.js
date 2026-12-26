// js/migration-tray.js
import { DEFAULT_PINNED_IDS, splitMigrationActions } from './migration-actions.js';

const FALLBACK_ICONS = {
  'calendar-arrow': '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M12 14h6m-3-3 3 3-3 3"/></svg>',
  'calendar-days': '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M8 14h.01M12 14h.01M16 14h.01"/></svg>',
  'calendar-range': '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M7 14h10M7 18h6"/></svg>',
  'calendar-pick': '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M12 15l2 2 4-4"/></svg>',
  'pause-circle': '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M10 9v6M14 9v6"/></svg>',
  'inbox-archive': '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8"/><path d="M1 3h22v5H1z"/><path d="M10 12h4"/></svg>',
  'note-dash': '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M9 15h6"/></svg>',
  'copy-plus': '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/><path d="M14.5 12v5M12 14.5h5"/></svg>',
  'clock-user': '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  'trash': '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>',
};

const INLINE_OPTIONS = {
  reschedule: [
    { id: 'tomorrow', icon: 'calendar-arrow', label: 'Tomorrow', payload: { mode: 'tomorrow', label: 'Tomorrow', days: 1 } },
    { id: '2days', icon: 'calendar-days', label: '2 days', payload: { mode: 'days', label: '2 days', days: 2 } },
    { id: '1week', icon: 'calendar-range', label: '1 week', payload: { mode: 'days', label: '1 week', days: 7 } },
    { id: 'calendar', icon: 'calendar-pick', label: 'Calendar', isCalendar: true },
  ],
};

export function createMigrationTray({
  getPinnedIds,
  onCommit,
  onUndoToast,
  onAfterClose,
  renderIcon,
} = {}) {
  let overlay = null;
  let activeTask = null;
  let activeSourceEl = null;
  let hoveredTarget = null;
  let inlineExpandedTile = null;
  let isOpen = false;
  let quickCardOpen = false;
  let closeTimer = null;
  let quickCardTimer = null;
  let mergeTimer = null;
  let sessionId = 0;
  let pendingSinkGhost = null;

  function resolveIcon(name) {
    const custom = typeof renderIcon === 'function' ? renderIcon(name) : '';
    return custom || FALLBACK_ICONS[name] || '';
  }

  function clearCloseTimer() {
    if (closeTimer) {
      window.clearTimeout(closeTimer);
      closeTimer = null;
    }
    if (quickCardTimer) {
      window.clearTimeout(quickCardTimer);
      quickCardTimer = null;
    }
    if (mergeTimer) {
      window.clearTimeout(mergeTimer);
      mergeTimer = null;
    }
  }

  function removeNodeSafely(node) {
    if (!node || !node.remove) return;
    try { node.remove(); } catch {}
  }

  function clearInlineState() {
    inlineExpandedTile = null;
    overlay?.querySelectorAll('.dl-migrate-tile').forEach((tile) => {
      tile.classList.remove('is-merging', 'is-inline-open', 'is-drop-hover', 'is-sinking');
      tile.querySelector('.dl-migrate-inline-grid')?.remove();
      tile.querySelector('.dl-migrate-inline-cal')?.remove();
    });
    document.querySelectorAll('.dl-migrate-ghost-merge').forEach((node) => removeNodeSafely(node));
  }

  function dismissGhost(ghostEl, { keepAnimatedNode = null } = {}) {
    const targets = new Set([
      ghostEl,
      activeSourceEl,
      ...document.querySelectorAll('.dl-ghost, .dl-drag-hint'),
    ]);
    targets.forEach((node) => {
      if (!node || node === keepAnimatedNode) return;
      removeNodeSafely(node);
    });
    if (!keepAnimatedNode) activeSourceEl = null;
  }

  function ensureOverlay() {
    if (overlay) return overlay;
    overlay = document.createElement('div');
    overlay.className = 'dl-migrate-overlay';
    overlay.setAttribute('aria-hidden', 'true');
    overlay.innerHTML = `
      <div class="dl-migrate-grid" role="group" aria-label="Migration actions"></div>
      <div class="dl-migrate-footer">
        <button type="button" class="dl-migrate-more-pill" data-role="more"></button>
        <button type="button" class="dl-migrate-cancel-btn" data-role="cancel">Cancel</button>
      </div>
      <div class="dl-migrate-card-host" hidden></div>
    `;

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay || e.target.closest('[data-role="cancel"]')) {
        close();
      }
    });

    document.body.appendChild(overlay);
    return overlay;
  }

  function renderGrid() {
    const el = ensureOverlay();
    const grid = el.querySelector('.dl-migrate-grid');
    const moreBtn = el.querySelector('[data-role="more"]');
    const pinnedIds = typeof getPinnedIds === 'function' ? getPinnedIds() : DEFAULT_PINNED_IDS;
    const { grid: tiles, overflow } = splitMigrationActions(pinnedIds);

    grid.innerHTML = tiles
      .map(
        (action) => `
          <button
            type="button"
            class="dl-migrate-tile"
            data-action-id="${action.id}"
            data-kind="${action.kind}"
            data-tone="${action.tone || 'default'}"
          >
            <span class="dl-migrate-icon">${resolveIcon(action.icon)}</span>
            <span class="dl-migrate-label">${action.label}</span>
          </button>
        `
      )
      .join('');

    moreBtn.textContent = overflow.length ? `More · ${overflow.length}` : 'More';
    moreBtn.dataset.overflowCount = String(overflow.length);

    grid.querySelectorAll('.dl-migrate-tile').forEach((tile) => {
      tile.addEventListener('click', () => {
        if (tile.classList.contains('is-inline-open') || tile.classList.contains('is-merging')) return;
        const action = tiles.find((a) => a.id === tile.dataset.actionId);
        if (action) triggerAction(action, tile, activeSourceEl);
      });
    });

    moreBtn.onclick = () => {
      dismissGhost(activeSourceEl);
      openOverflowSheet(overflow, moreBtn);
    };
  }

  function morphGhostIntoTile(targetEl, ghostEl, onDone) {
    const sourceNode = ghostEl || activeSourceEl || pendingSinkGhost;
    if (!targetEl) {
      dismissGhost(sourceNode);
      onDone?.();
      return;
    }

    const tr = targetEl.getBoundingClientRect();
    const gr = sourceNode?.getBoundingClientRect?.();
    const merger = document.createElement('div');
    merger.className = 'dl-migrate-ghost-merge';

    const startLeft = gr?.left ?? tr.left;
    const startTop = gr?.top ?? tr.top;
    const startWidth = gr?.width ?? tr.width;
    const startHeight = gr?.height ?? Math.max(44, tr.height * 0.45);

    merger.style.left = `${startLeft}px`;
    merger.style.top = `${startTop}px`;
    merger.style.width = `${startWidth}px`;
    merger.style.height = `${startHeight}px`;
    merger.style.borderRadius = '14px';
    merger.style.opacity = '0.96';
    merger.textContent = activeTask?.title || '';

    dismissGhost(sourceNode);
    removeNodeSafely(pendingSinkGhost);
    pendingSinkGhost = null;

    document.body.appendChild(merger);
    targetEl.classList.remove('is-drop-hover');
    targetEl.classList.add('is-merging');

    requestAnimationFrame(() => {
      merger.style.left = `${tr.left}px`;
      merger.style.top = `${tr.top}px`;
      merger.style.width = `${tr.width}px`;
      merger.style.height = `${tr.height}px`;
      merger.style.borderRadius = '24px';
      merger.style.opacity = '0';
    });

    const currentSession = sessionId;
    mergeTimer = window.setTimeout(() => {
      mergeTimer = null;
      removeNodeSafely(merger);
      if (sessionId !== currentSession || !isOpen) return;
      targetEl.classList.remove('is-merging');
      targetEl.classList.add('is-sinking');
      onDone?.();
    }, 260);
  }

  function applyFlip(card, sourceEl) {
    if (!card || !sourceEl?.getBoundingClientRect) return;
    const sourceRect = sourceEl.getBoundingClientRect();
    if (!sourceRect.width || !sourceRect.height) return;

    const cardRect = card.getBoundingClientRect();
    const dx = sourceRect.left + sourceRect.width / 2 - (cardRect.left + cardRect.width / 2);
    const dy = sourceRect.top + sourceRect.height / 2 - (cardRect.top + cardRect.height / 2);
    const sx = sourceRect.width / Math.max(cardRect.width, 1);
    const sy = sourceRect.height / Math.max(cardRect.height, 1);

    card.style.transformOrigin = 'center center';
    card.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`;
    card.style.opacity = '0.6';
    void card.offsetWidth;
    card.style.transition =
      'transform 280ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease';
    card.style.transform = 'translate3d(0, 0, 0) scale(1)';
    card.style.opacity = '1';
  }

  function renderInlineGrid(tile, action) {
    const defs = INLINE_OPTIONS[action.id];
    if (!defs) return;
    tile.querySelector('.dl-migrate-inline-grid')?.remove();
    const grid = document.createElement('div');
    grid.className = 'dl-migrate-inline-grid';

    defs.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dl-migrate-inline-opt';
      btn.innerHTML = `<span class="dl-migrate-inline-icon" aria-hidden="true">${resolveIcon(opt.icon)}</span><span>${opt.label}</span>`;
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (opt.isCalendar) {
          openInlineCalendar(tile, action);
        } else {
          commitAction(action, opt.payload, tile, null);
        }
      });
      grid.appendChild(btn);
    });

    tile.appendChild(grid);
    tile.classList.add('is-inline-open');
  }

  function openInlineCalendar(tile, action) {
    tile.querySelector('.dl-migrate-inline-grid')?.remove();
    tile.querySelector('.dl-migrate-inline-cal')?.remove();
    const cal = document.createElement('div');
    cal.className = 'dl-migrate-inline-cal';
    const defaultDate = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    cal.innerHTML = `
      <input type="date" value="${defaultDate}" aria-label="Pick date" />
      <div class="dl-migrate-inline-cal-actions">
        <button type="button" data-cal-cancel>Back</button>
        <button type="button" data-cal-confirm>Confirm</button>
      </div>
    `;
    cal.querySelector('[data-cal-cancel]')?.addEventListener('click', (ev) => {
      ev.stopPropagation();
      cal.remove();
      renderInlineGrid(tile, action);
    });
    cal.querySelector('[data-cal-confirm]')?.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const picked = cal.querySelector('input[type="date"]')?.value || defaultDate;
      commitAction(action, { mode: 'date', date: picked, label: picked }, tile, null);
    });
    tile.appendChild(cal);
    tile.classList.add('is-inline-open');
  }

  function openOverflowSheet(overflowActions, sourceBtn) {
    const el = ensureOverlay();
    const host = el.querySelector('.dl-migrate-card-host');
    quickCardOpen = true;
    el.classList.add('has-card-open');
    host.hidden = false;

    host.innerHTML = `
      <div class="dl-migrate-quickcard" role="dialog" aria-label="More migration actions">
        <div class="dl-migrate-quickcard-head">
          <strong>More Actions</strong>
          <button type="button" data-qc-close aria-label="Close">✕</button>
        </div>
        <div class="dl-list">
          ${overflowActions
            .map(
              (a) => `
                <button type="button" class="dl-chip" data-overflow-id="${a.id}">
                  ${a.label}
                </button>
              `
            )
            .join('')}
        </div>
      </div>
    `;

    const card = host.firstElementChild;
    applyFlip(card, sourceBtn);

    host.addEventListener('click', (ev) => {
      if (ev.target === host) close();
    }, { once: true });
    card.querySelector('[data-qc-close]')?.addEventListener('click', () => close());
    card.querySelectorAll('[data-overflow-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = overflowActions.find((a) => a.id === btn.dataset.overflowId);
        if (action) triggerAction(action, btn, null);
      });
    });
  }

  function closeQuickCard() {
    if (!overlay) return;
    const host = overlay.querySelector('.dl-migrate-card-host');
    quickCardOpen = false;
    overlay.classList.remove('has-card-open');
    if (host) {
      host.innerHTML = '';
      host.hidden = true;
    }
  }

  function commitAction(action, payload, targetEl, ghostEl) {
    const task = activeTask;
    if (!task) return;
    const currentSession = sessionId;

    if (ghostEl) {
      pendingSinkGhost = null;
      morphGhostIntoTile(targetEl, ghostEl);
    }

    const result = action.onApply ? action.onApply(task, payload) : null;
    if (typeof onCommit === 'function') {
      onCommit({ action, task, payload, result });
    }
    if (typeof onUndoToast === 'function' && result?.undoLabel) {
      onUndoToast({
        label: result.undoLabel,
        actionId: action.id,
        task,
        payload,
      });
    }

    clearCloseTimer();
    closeTimer = window.setTimeout(() => {
      if (sessionId === currentSession) close();
    }, 260);
  }

  function triggerAction(action, targetEl, ghostEl) {
    if (!activeTask) return;
    const currentSession = sessionId;
    const sinkNode = ghostEl || activeSourceEl || pendingSinkGhost;
    if (sinkNode) pendingSinkGhost = sinkNode;

    document.querySelectorAll('.dl-drag-hint').forEach((n) => removeNodeSafely(n));

    const inlineDefs = INLINE_OPTIONS[action.id];
    if (inlineDefs && targetEl?.classList?.contains('dl-migrate-tile')) {
      clearCloseTimer();
      morphGhostIntoTile(targetEl, sinkNode, () => {
        if (sessionId !== currentSession || !activeTask || !isOpen) return;
        inlineExpandedTile = targetEl;
        renderInlineGrid(targetEl, action);
      });
      return;
    }

    morphGhostIntoTile(targetEl, sinkNode, () => {
      if (sessionId !== currentSession || !activeTask || !isOpen) return;
      commitAction(action, null, targetEl, null);
    });
  }

  function open(task, sourceEl = null) {
    clearCloseTimer();
    clearInlineState();
    sessionId += 1;
    activeTask = task;
    activeSourceEl = sourceEl;
    renderGrid();
    const el = ensureOverlay();
    closeQuickCard();
    isOpen = true;
    el.classList.add('is-open');
    el.setAttribute('aria-hidden', 'false');
  }

  function updateHover(clientX, clientY) {
    if (!isOpen || quickCardOpen || inlineExpandedTile || !overlay) return null;
    const targets = overlay.querySelectorAll('.dl-migrate-tile, .dl-migrate-more-pill');
    let match = null;

    targets.forEach((node) => {
      const r = node.getBoundingClientRect();
      const inside =
        clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom;
      node.classList.toggle('is-drop-hover', inside);
      if (inside) match = node;
    });

    hoveredTarget = match;
    return match;
  }

  function handleDrop(clientX, clientY, ghostEl) {
    if (!isOpen) return false;
    if (ghostEl) activeSourceEl = ghostEl;
    if (quickCardOpen || inlineExpandedTile) {
      dismissGhost(ghostEl);
      return true;
    }

    const target = updateHover(clientX, clientY);
    if (!target) {
      close();
      return false;
    }

    if (target.dataset.role === 'more') {
      const pinnedIds = typeof getPinnedIds === 'function' ? getPinnedIds() : DEFAULT_PINNED_IDS;
      const { overflow } = splitMigrationActions(pinnedIds);
      dismissGhost(ghostEl);
      openOverflowSheet(overflow, target);
      return true;
    }

    const pinnedIds = typeof getPinnedIds === 'function' ? getPinnedIds() : DEFAULT_PINNED_IDS;
    const { grid } = splitMigrationActions(pinnedIds);
    const action = grid.find((a) => a.id === target.dataset.actionId);
    if (!action) {
      close();
      return false;
    }

    triggerAction(action, target, ghostEl);
    return true;
  }

  function close() {
    clearCloseTimer();
    dismissGhost(activeSourceEl);
    removeNodeSafely(pendingSinkGhost);
    pendingSinkGhost = null;
    clearInlineState();
    if (!overlay) return;
    isOpen = false;
    quickCardOpen = false;
    hoveredTarget = null;
    activeTask = null;
    overlay.classList.remove('is-open', 'has-card-open');
    overlay.setAttribute('aria-hidden', 'true');
    const host = overlay.querySelector('.dl-migrate-card-host');
    if (host) {
      host.innerHTML = '';
      host.hidden = true;
    }
    overlay.querySelectorAll('.is-drop-hover').forEach((n) => n.classList.remove('is-drop-hover'));
    onAfterClose?.();
  }

  return {
    open,
    close,
    updateHover,
    handleDrop,
    isOpen: () => isOpen,
    isQuickCardOpen: () => quickCardOpen,
    getSourceEl: () => activeSourceEl,
    getHoveredTarget: () => hoveredTarget,
  };
}
