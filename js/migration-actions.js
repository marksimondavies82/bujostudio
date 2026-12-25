// js/migration-actions.js
export const DEFAULT_PINNED_IDS = ['reschedule', 'pause', 'someday'];

export const MIGRATION_ACTIONS = [
  {
    id: 'reschedule',
    label: 'Reschedule',
    icon: 'calendar-arrow',
    kind: 'quick-card',
    quickCardType: 'reschedule',
    onApply(task, payload) {
      return { undoLabel: `Moved "${task.title}" to ${payload?.label || 'later'}` };
    },
  },
  {
    id: 'pause',
    label: 'Pause',
    icon: 'pause-circle',
    kind: 'quick-card',
    quickCardType: 'pause',
    onApply(task, payload) {
      return { undoLabel: `Paused "${task.title}" (${payload?.label || '3 days'})` };
    },
  },
  {
    id: 'someday',
    label: 'Someday',
    icon: 'inbox-archive',
    kind: 'instant',
    onApply(task) {
      return { undoLabel: `Sent "${task.title}" to Someday` };
    },
  },
  {
    id: 'note',
    label: 'To Note',
    icon: 'note-dash',
    kind: 'instant',
    onApply(task) {
      return { undoLabel: `Converted "${task.title}" to Note` };
    },
  },
  {
    id: 'duplicate',
    label: 'Duplicate',
    icon: 'copy-plus',
    kind: 'instant',
    onApply(task) {
      return { undoLabel: `Duplicated "${task.title}"` };
    },
  },
  {
    id: 'waiting',
    label: 'Waiting On',
    icon: 'clock-user',
    kind: 'instant',
    onApply(task) {
      return { undoLabel: `Marked "${task.title}" Waiting On` };
    },
  },
  {
    id: 'delete',
    label: 'Delete',
    icon: 'trash',
    kind: 'instant',
    fixed: true,
    tone: 'danger',
    onApply(task) {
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
