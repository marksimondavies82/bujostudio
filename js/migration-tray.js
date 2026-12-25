// js/migration-tray.js
import { DEFAULT_PINNED_IDS, splitMigrationActions } from './migration-actions.js';

const FALLBACK_ICONS = {
  'calendar-arrow': '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M12 14h6m-3-3 3 3-3 3"/></svg>',
  'pause-circle': '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M10 9v6M14 9v6"/></svg>',
  'inbox-archive': '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8"/><path d="M1 3h22v5H1z"/><path d="M10 12h4"/></svg>',
  'note-dash': '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M9 15h6"/></svg>',
  'copy-plus': '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/><path d="M14.5 12v5M12 14.5h5"/></svg>',
  'clock-user': '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  'trash': '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>',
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
  let isOpen = false;
  let quickCardOpen = false;
  let closeTimer = null;
  let sessionId = 0;

  function resolveIcon(name) {
    const custom = typeof renderIcon === 'function' ? renderIcon(name) : '';
    return custom || FALLBACK_ICONS[name] || '';
  }

  function clearCloseTimer() {
    if (closeTimer) {
      window.clearTimeout(closeTimer);
      closeTimer = null;
    }
  }

  function dismissGhost(ghostEl) {
    const targets = new Set([ghostEl, activeSourceEl, ...document.querySelectorAll('.dl-ghost, .dl-drag-hint')]);
    targets.forEach((node) => {
      if (!node || !node.remove) return;
      try { node.remove(); } catch {}
    });
    activeSourceEl = null;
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
        const action = tiles.find((a) => a.id === tile.dataset.actionId);
        if (action) triggerAction(action, tile, activeSourceEl);
      });
    });

    moreBtn.onclick = () => {
      dismissGhost(activeSourceEl);
      openOverflowSheet(overflow, moreBtn);
    };
  }

function removeNodeSafely(node) {
    if (!node || !node.remove) return;
    try { node.remove(); } catch {}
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

  function animateSink(targetEl, ghostEl) {
    if (targetEl) {
      targetEl.classList.remove('is-sinking');
      void targetEl.offsetWidth;
      targetEl.classList.add('is-sinking');
    }

    const g = ghostEl || activeSourceEl;
    if (!g || !targetEl) {
      dismissGhost(ghostEl);
      return;
    }

    // Remove stray hints/other ghosts, but let the dragged card sink into targetEl
    dismissGhost(ghostEl, { keepAnimatedNode: g });
    activeSourceEl = null;

    const targetRect = targetEl.getBoundingClientRect();
    const gRect = g.getBoundingClientRect();
    const destX = targetRect.left + targetRect.width / 2 - gRect.width / 2;
    const destY = targetRect.top + targetRect.height / 2 - gRect.height / 2;

    g.style.pointerEvents = 'none';
    g.style.visibility = 'visible';
    g.style.transformOrigin = 'center center';
    void g.offsetWidth;
    g.style.transition =
      'transform 240ms cubic-bezier(0.32, 0.72, 0, 1), opacity 210ms ease-out';
    g.style.transform = `translate3d(${destX}px, ${destY}px, 0) scale(0.32)`;
    g.style.opacity = '0';

    window.setTimeout(() => removeNodeSafely(g), 260);
  }

function openQuickCard(action, sourceTile) {
    const el = ensureOverlay();
    const host = el.querySelector('.dl-migrate-card-host');

    quickCardOpen = true;
    el.classList.add('has-card-open');
    host.hidden = false;

    const isReschedule = action.quickCardType === 'reschedule';
    host.innerHTML = isReschedule
      ? `
        <div class="dl-migrate-quickcard" role="dialog" aria-label="Reschedule task">
          <div class="dl-migrate-quickcard-head">
            <strong>Reschedule</strong>
            <button type="button" data-qc-close aria-label="Close">✕</button>
          </div>
          <div class="dl-chip-row">
            <button type="button" class="dl-chip is-active" data-preset="tomorrow">Tomorrow</button>
            <button type="button" class="dl-chip" data-preset="next-week">Next Week</button>
            <button type="button" class="dl-chip" data-preset="monthly-log">Monthly Log</button>
          </div>
          <input type="date" class="dl-migrate-date-input" />
          <div class="dl-composer-foot">
            <button type="button" class="dl-chip dl-btn-primary" data-qc-confirm>Move</button>
          </div>
        </div>
      `
      : `
        <div class="dl-migrate-quickcard" role="dialog" aria-label="Pause task">
          <div class="dl-migrate-quickcard-head">
            <strong>Pause</strong>
            <button type="button" data-qc-close aria-label="Close">✕</button>
          </div>
          <div class="dl-chip-row">
            <button type="button" class="dl-chip is-active" data-days="3">3 days</button>
            <button type="button" class="dl-chip" data-days="7">1 week</button>
            <button type="button" class="dl-chip" data-days="14">2 weeks</button>
          </div>
          <div class="dl-composer-foot">
            <button type="button" class="dl-chip dl-btn-primary" data-qc-confirm>Pause Task</button>
          </div>
        </div>
      `;

    const card = host.firstElementChild;
    applyFlip(card, sourceTile);

    let selectedPayload = isReschedule
      ? { mode: 'tomorrow', label: 'Tomorrow' }
      : { days: 3, label: '3 days' };

    card.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        card.querySelectorAll('[data-preset]').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        selectedPayload = { mode: btn.dataset.preset, label: btn.textContent.trim() };
      });
    });

    card.querySelectorAll('[data-days]').forEach((btn) => {
      btn.addEventListener('click', () => {
        card.querySelectorAll('[data-days]').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        const days = Number(btn.dataset.days);
        selectedPayload = { days, label: `${days} days` };
      });
    });

    const dateInput = card.querySelector('.dl-migrate-date-input');
    if (dateInput) {
      dateInput.addEventListener('change', () => {
        if (!dateInput.value) return;
        card.querySelectorAll('[data-preset]').forEach((b) => b.classList.remove('is-active'));
        selectedPayload = { mode: 'date', date: dateInput.value, label: dateInput.value };
      });
    }

    host.addEventListener('click', (ev) => {
      if (ev.target === host) close();
    }, { once: true });
    card.querySelector('[data-qc-close]')?.addEventListener('click', () => close());
    card.querySelector('[data-qc-confirm]')?.addEventListener('click', () => {
      commitAction(action, selectedPayload, card, null);
    });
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

  function commitAction(action, payload, targetEl, ghostEl) {
    const task = activeTask;
    if (!task) return;
    const currentSession = sessionId;

    animateSink(targetEl, ghostEl);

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
    }, 180);
  }

    const card = host.firstElementChild;
    applyFlip(card, sourceTile);

    let selectedPayload = isReschedule
      ? { mode: 'tomorrow', label: 'Tomorrow' }
      : { days: 3, label: '3 days' };

    card.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        card.querySelectorAll('[data-preset]').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        selectedPayload = { mode: btn.dataset.preset, label: btn.textContent.trim() };
      });
    });

    card.querySelectorAll('[data-days]').forEach((btn) => {
      btn.addEventListener('click', () => {
        card.querySelectorAll('[data-days]').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        const days = Number(btn.dataset.days);
        selectedPayload = { days, label: `${days} days` };
      });
    });

    const dateInput = card.querySelector('.dl-migrate-date-input');
    if (dateInput) {
      dateInput.addEventListener('change', () => {
        if (!dateInput.value) return;
        card.querySelectorAll('[data-preset]').forEach((b) => b.classList.remove('is-active'));
        selectedPayload = { mode: 'date', date: dateInput.value, label: dateInput.value };
      });
    }

    card.querySelector('[data-qc-close]')?.addEventListener('click', closeQuickCard);
    card.querySelector('[data-qc-confirm]')?.addEventListener('click', () => {
      commitAction(action, selectedPayload, card, null);
    });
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
          <button type="button" data-qc-close aria-label="Back">✕</button>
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

    applyFlip(host.firstElementChild, sourceBtn);

    host.querySelector('[data-qc-close]')?.addEventListener('click', closeQuickCard);
    host.querySelectorAll('[data-overflow-id]').forEach((btn) => {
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

    animateSink(targetEl, ghostEl);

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
    }, 220);
  }

  function triggerAction(action, targetEl, ghostEl) {
    if (!activeTask) return;
    if (action.kind === 'quick-card') {
      dismissGhost(ghostEl);
      openQuickCard(action, targetEl);
      return;
    }
    commitAction(action, null, targetEl, ghostEl);
  }

  function open(task, sourceEl = null) {
    clearCloseTimer();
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
    if (!isOpen || quickCardOpen || !overlay) return null;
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
    if (quickCardOpen) {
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
