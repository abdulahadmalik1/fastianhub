'use client';

import { useEffect, useState } from 'react';
import Icon from './Icon';
import styles from './QABanner.module.css';

const OPTIONS = ['Interested', 'No'] as const;
const BALLOT_KEY = 'fastianhub_support_poll_v1';
const DISMISSED_KEY = BALLOT_KEY + '_dismissed';
const FORMSPREE_URL = 'https://formspree.io/f/mdeklpnp';
type Phase = 'hidden' | 'open' | 'saving' | 'error' | 'thanks';

async function submitVote(choice: typeof OPTIONS[number]) {
  // Two tabs voting for the first time must use the same anonymous ballot.
  const ballot = await navigator.locks.request(BALLOT_KEY, () => {
    const existing = localStorage.getItem(BALLOT_KEY);
    if (existing) return existing;
    const id = crypto.randomUUID();
    localStorage.setItem(BALLOT_KEY, id);
    return id;
  });

  const { app } = await import('@/lib/firebase');
  const { projectId, apiKey } = app.options;
  const database = `projects/${projectId}/databases/(default)`;
  const url = new URL(`https://firestore.googleapis.com/v1/${database}/documents:commit`);
  url.searchParams.set('key', apiKey!);
  // Create-only write; Firestore stamps createdAt with its own clock, which the rules require.
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      writes: [{
        update: { name: `${database}/documents/supportPollVotes/${ballot}`, fields: { choice: { stringValue: choice } } },
        currentDocument: { exists: false },
        updateTransforms: [{ fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' }],
      }],
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (response.ok) {
    const votedAt: unknown = (await response.json().catch(() => null))?.writeResults?.[0]?.transformResults?.[0]?.timestampValue;
    notifyOwner(choice, typeof votedAt === 'string' ? votedAt : new Date().toISOString());
    return;
  }
  // A retry after a lost acknowledgement can find the original ballot, which was already announced.
  if (response.status === 409 && (await response.json()).error?.status === 'ALREADY_EXISTS') return;
  throw new Error('Vote could not be saved.');
}

const PAKISTAN_TIME = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Karachi' });

// Emails the owner through Formspree. The vote is already saved, so a failed notice never affects the voter.
// The labels are written for the inbox, which also receives other FastianHub forms.
function notifyOwner(choice: typeof OPTIONS[number], votedAt: string) {
  fetch(FORMSPREE_URL, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      _subject: `FastianHub poll vote: ${choice} (Private 1:1 sessions)`,
      'Form': 'FastianHub homepage poll: Private 1:1 sessions',
      'Question': 'Should we introduce private 1:1 sessions?',
      'Vote': choice,
      'Voted at': `${PAKISTAN_TIME.format(new Date(votedAt))} (Pakistan time)`,
      'Page': window.location.href,
      'Stored in': 'Firestore collection supportPollVotes',
    }),
    keepalive: true,
  }).catch(() => { /* Firestore keeps the vote either way. */ });
}

export default function QABanner() {
  const [phase, setPhase] = useState<Phase>('hidden');

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        if (!localStorage.getItem(DISMISSED_KEY)) setPhase('open');
      } catch { /* Voting requires persistent browser storage. */ }
    });
    function syncDismissal(event: StorageEvent) {
      if (event.key === DISMISSED_KEY && event.newValue) setPhase('hidden');
    }
    window.addEventListener('storage', syncDismissal);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('storage', syncDismissal);
    };
  }, []);

  useEffect(() => {
    if (phase !== 'thanks') return;
    const timeout = window.setTimeout(() => setPhase('hidden'), 2400);
    return () => window.clearTimeout(timeout);
  }, [phase]);

  async function vote(choice: typeof OPTIONS[number]) {
    setPhase('saving');
    try {
      await submitVote(choice);
      localStorage.setItem(DISMISSED_KEY, '1');
      setPhase(current => current === 'hidden' ? current : 'thanks');
    } catch {
      setPhase(current => current === 'hidden' ? current : 'error');
    }
  }

  function dismiss() {
    try { localStorage.setItem(DISMISSED_KEY, '1'); } catch { /* Still close this view. */ }
    setPhase('hidden');
  }

  if (phase === 'hidden') return null;

  return (
    <aside className={`container ${styles.poll}`} aria-labelledby="support-poll-question">
      <div>
        <p id="support-poll-question" className={styles.question}>Should we introduce private 1:1 sessions?</p>
        <p id="support-poll-description" className={styles.description}>Paid support for assignments, projects, and exams.</p>
      </div>
      <div className={styles.responses}>
        {phase !== 'thanks' && <div className={styles.choices} role="group" aria-labelledby="support-poll-question" aria-describedby="support-poll-description">
          {OPTIONS.map(choice => <button key={choice} type="button" disabled={phase === 'saving'} onClick={() => vote(choice)}>{choice}</button>)}
        </div>}
        <span role="status" className={styles.status}>
          {phase === 'saving' && <span className="sr-only">Saving your vote…</span>}
          {phase === 'thanks' && 'Thanks for voting.'}
          {phase === 'error' && 'Couldn’t save your vote. Try again.'}
        </span>
      </div>
      <button type="button" className={styles.close} onClick={dismiss} aria-label="Dismiss poll"><Icon name="close" size={14} /></button>
    </aside>
  );
}
