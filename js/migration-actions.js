// js/migration-actions.js
export const DEFAULT_PINNED_IDS = ['reschedule', 'pause', 'someday'];

export const MIGRATION_ACTIONS = [
  {
    id: 'reschedule',
    label: 'Reschedule',
    icon: 'calendar-arrow', // swap with your existing app SVG icon helper
    kind: 'quick-card',
    quickCardType: 'reschedule',
    onApply(task, payload) {
      // TODO: Wire to new Calendar / Monthly Log spreads when ready
      console.log('[Migration placeholder] Reschedule:', task.id, payload);
      return { undoLabel: `Moved "${task.title}" to ${payload.label}` };
    },
  },
  {
    id: 'pause',
    label: 'Pause',
    icon: 'pause-circle',
    kind: 'quick-card',
    quickCardType: 'pause',
    onApply(task, payload) {
      // TODO: Wire to snoozed/deferred task filter
      console.log('[Migration placeholder] Pause:', task.id, payload);
      return { undoLabel: `Paused "${task.title}" (${payload.label})` };
    },
  },
  {
    id: 'someday',
    label: 'Someday',
    icon: 'inbox-archive',
    kind: 'instant',
    onApply(task) {
      // TODO: Wire to new Someday / Maybe spread
      console.log('[Migration placeholder] Someday:', task.id);
      return { undoLabel: `Sent "${task.title}" to Someday` };
    },
  },
  {
    id: 'note',
    label: 'To Note',
    icon: 'note-dash',
    kind: 'instant',
    onApply(task) {
      // TODO: Convert task bullet to note in Daily Log
      console.log('[Migration placeholder] To Note:', task.id);
      return { undoLabel: `Converted "${task.title}" to Note` };
    },
  },
  {
    id: 'duplicate',
    label: 'Duplicate',
    icon: 'copy-plus',
    kind: 'instant',
    onApply(task) {
      console.log('[Migration placeholder] Duplicate:', task.id);
      return { undoLabel: `Duplicated "${task.title}"` };
    },
  },
  {
    id: 'waiting',
    label: 'Waiting On',
    icon: 'clock-user',
    kind: 'instant',
    onApply(task) {
      console.log('[Migration placeholder] Waiting On:', task.id);
      return { undoLabel: `Marked "${task.title}" Waiting On` };
    },
  },
  {
    id: 'delete',
    label: 'Delete',
    icon: 'trash',
    kind: 'instant',
    fixed: true, // Always occupies slot 4 in the 2×2 grid
    tone: 'danger',
    onApply(task) {
      // TODO: Soft-delete task & restore on Undo
      console.log('[Migration placeholder] Delete:', task.id);
      return { undoLabel: `Deleted "${task.title}"` };
    },
  },
];

export function splitMigrationActions(pinnedIds = DEFAULT_PINNED_IDS) {
  const fixed = MIGRATION_ACTIONS.find((a) => a.fixed);
  const pinned = pinnedIds
    .slice(0, 3)
    .map((id) => MIGRATION_ACTIONS.find((a) => a.id === id && !a.fixed))
    .filter(Boolean);
  const pinnedSet = new Set([...pinned.map((a) => a.id), fixed?.id].filter(Boolean));
  const overflow = MIGRATION_ACTIONS.filter((a) => !pinnedSet.has(a.id));
  return { grid: [...pinned, fixed].filter(Boolean), overflow };
}
