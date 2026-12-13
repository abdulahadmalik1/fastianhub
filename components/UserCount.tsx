'use client';

import { useSyncExternalStore } from 'react';
import { whenIdle } from '@/lib/when-idle';

const formatter = new Intl.NumberFormat('en-US');
const listeners = new Set<() => void>();
let count: number | null | undefined;
let stop: (() => void) | undefined;

function publish(value: number | null) {
  count = value;
  listeners.forEach(notify => notify());
}

function watchCount() {
  let disposed = false;
  let unsubscribe: (() => void) | undefined;

  // Start Firebase once the page is idle, so it never competes with the first taps.
  const cancelStart = whenIdle(() => void Promise.all([import('@/lib/firebase'), import('firebase/firestore')])
    .then(([{ db }, { doc, onSnapshot }]) => {
      if (disposed) return;
      unsubscribe = onSnapshot(doc(db, 'siteStats', 'public'), snapshot => {
        if (disposed) return;
        const value: unknown = snapshot.data()?.userCount;
        if (snapshot.metadata.fromCache && value === undefined && count != null) return;
        publish(typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null);
      }, () => {
        if (!disposed) publish(null);
      });
    })
    .catch(() => {
      if (!disposed) publish(null);
    }));

  return () => { disposed = true; cancelStart(); unsubscribe?.(); };
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  stop ??= watchCount();
  return () => {
    listeners.delete(notify);
    // Campus navigation replaces one archive with another in the same commit.
    queueMicrotask(() => {
      if (listeners.size) return;
      stop?.();
      stop = undefined;
    });
  };
}

function getCount() { return count; }

export default function UserCount() {
  const count = useSyncExternalStore(subscribe, getCount, () => undefined);

  return <div className="user-count-slot" role="status" aria-live="polite" aria-atomic="true">
    <span className="user-count" aria-busy={count === undefined}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        <circle cx="9" cy="7" r="4" />
      </svg>
      <span>
        <strong>{count === undefined ? '…' : count === null ? '—' : formatter.format(count)}</strong>
        {count === 1 ? 'user' : 'users'}
      </span>
    </span>
  </div>;
}
