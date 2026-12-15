// Shared between the timetable and the small "Synced 2 min ago" note above it.
export type SyncState = {
  /** held: FAST's sheet was read but isn't a full week, so the last full timetable is shown */
  status: 'checking' | 'synced' | 'held' | 'failed';
  /** When FastianHub last read FAST's sheet */
  checkedAt: string | null;
};

let state: SyncState = { status: 'checking', checkedAt: null };
const listeners = new Set<() => void>();

export const syncStatus = {
  get: () => state,
  set(next: SyncState) {
    state = next;
    listeners.forEach(listener => listener());
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  },
};
