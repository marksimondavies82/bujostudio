// js/migration-tray.js
import { DEFAULT_PINNED_IDS, splitMigrationActions } from './migration-actions.js';

export function createMigrationTray({ getPinnedIds, onCommit, onUndoToast, renderIcon } = {}) {
  let overlay = null;
  let activeTask = null;
  let activeSourceEl = null;
  let hoveredTarget = null;
  let isOpen = false;
  let quickCardOpen = false;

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
            <span class="dl-migrate-icon">${renderIcon ? renderIcon(action.icon) : ''}</span>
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
        if (action) triggerAction(action, tile);
      });
    });

    moreBtn.onclick = () => openOverflowSheet(overflow, moreBtn);
  }

  function animateSink(targetEl, ghostEl) {
    if (!targetEl) return;
    targetEl.classList.remove('is-sinking');
    void targetEl.offsetWidth;
    targetEl.classList.add('is-sinking');

    if (ghostEl) {
      const rect = targetEl.getBoundingClientRect();
      ghostEl.style.transition =
        'transform 240ms cubic-bezier(0.32, 0.72, 0, 1), opacity 200ms ease';
      ghostEl.style.transform = `translate3d(${rect.left + rect.width / 2}px, ${
        rect.top + rect.height / 2
      }px, 0) scale(0.35)`;
      ghostEl.style.opacity = '0';
    }
  }

  function openQuickCard(action, sourceTile) {
    const el = ensureOverlay();
    const host = el.querySelector('.dl-migrate-card-host');
    const sourceRect = sourceTile.getBoundingClientRect();

    quickCardOpen = true;
    el.classList.add('has-card-open');
    host.hidden = false;

    const isReschedule = action.quickCardType === 'reschedule';
    host.innerHTML = isReschedule
      ? `
        <div class="dl-migrate-quickcard" role="dialog" aria-label="Reschedule task">
          <div class="dl-migrate-quickcard-head">
            <strong>Reschedule</strong>
            <button type="button" data-qc-close aria-label="Back">✕</button>
          </div>
          <div class="dl-chip-row">
            <button type="button" class="dl-chip" data-preset="tomorrow">Tomorrow</button>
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
            <button type="button" data-qc-close aria-label="Back">✕</button>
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
    // FLIP invert from the exact tile footprint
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
      commitAction(action, selectedPayload, card);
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

    host.querySelector('[data-qc-close]')?.addEventListener('click', closeQuickCard);
    host.querySelectorAll('[data-overflow-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = overflowActions.find((a) => a.id === btn.dataset.overflowId);
        if (action) triggerAction(action, btn);
      });
    });
  }

  function closeQuickCard() {
    if (!overlay) return;
    const host = overlay.querySelector('.dl-migrate-card-host');
    quickCardOpen = false;
    overlay.classList.remove('has-card-open');
    host.innerHTML = '';
    host.hidden = true;
  }

  function commitAction(action, payload, targetEl, ghostEl) {
    const task = activeTask;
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

    window.setTimeout(() => close(), 240);
  }

  function triggerAction(action, targetEl, ghostEl) {
    if (!activeTask) return;
    if (action.kind === 'quick-card') {
      // Hide ghost so it never sits over the expanded quick card
      if (ghostEl) ghostEl.style.opacity = '0';
      openQuickCard(action, targetEl);
      return;
    }
    commitAction(action, null, targetEl, ghostEl);
  }

  function open(task, sourceEl = null) {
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
    if (quickCardOpen) return true; // Keep tray open while user interacts with quick card

    const target = updateHover(clientX, clientY);
    if (!target) {
      close();
      return false;
    }

    if (target.dataset.role === 'more') {
      const pinnedIds = typeof getPinnedIds === 'function' ? getPinnedIds() : DEFAULT_PINNED_IDS;
      const { overflow } = splitMigrationActions(pinnedIds);
      if (ghostEl) ghostEl.style.opacity = '0';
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
    if (!overlay) return;
    isOpen = false;
    quickCardOpen = false;
    hoveredTarget = null;
    activeTask = null;
    activeSourceEl = null;
    overlay.classList.remove('is-open', 'has-card-open');
    overlay.setAttribute('aria-hidden', 'true');
    const host = overlay.querySelector('.dl-migrate-card-host');
    if (host) {
      host.innerHTML = '';
      host.hidden = true;
    }
    overlay.querySelectorAll('.is-drop-hover').forEach((n) => n.classList.remove('is-drop-hover'));
  }

  return {
    open,
    close,
    updateHover,
    handleDrop,
    isOpen: () => isOpen,
    isQuickCardOpen: () => quickCardOpen,
    getSourceEl: () => activeSourceEl,
  };
}
