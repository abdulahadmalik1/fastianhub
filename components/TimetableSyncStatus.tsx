'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import styles from '@/components/TimetableApp.module.css';
import { syncStatus, type SyncState } from '@/lib/timetable/sync-status';

const initial: SyncState = { status: 'checking', checkedAt: null };

function ago(iso: string, now: number) {
  const minutes = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60_000));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} h ago`;
  return `on ${new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Karachi' }).format(new Date(iso))}`;
}

/** "Synced 2 min ago": when the timetable was last read from FAST's official sheet. */
export default function TimetableSyncStatus() {
  const state = useSyncExternalStore(syncStatus.subscribe, syncStatus.get, () => initial);
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    queueMicrotask(tick);
    const timer = setInterval(tick, 30_000);
    return () => clearInterval(timer);
  }, []);

  const when = state.checkedAt && now ? ago(state.checkedAt, now) : null;
  const label = state.status === 'checking' ? 'Syncing…'
    : state.status === 'synced' ? `Synced ${when ?? 'just now'}`
    : state.status === 'held' ? `Last full sync ${when ?? ''}`.trim()
    : typeof navigator !== 'undefined' && !navigator.onLine ? `Offline${when ? ` · synced ${when}` : ''}`
    : `Not synced${when ? ` · last ${when}` : ''}`;

  const title = state.status === 'held'
    ? "FAST's sheet is being changed right now (for example in dead week), so the last full timetable is shown."
    : "When this timetable was last read from FAST's official sheet";
  return <p className={styles.syncStatus} data-status={state.status} role="status" title={title}>
    <span className={styles.syncDot} aria-hidden="true" />{label}
  </p>;
}
