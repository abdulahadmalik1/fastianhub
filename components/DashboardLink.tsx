'use client';

import Link from 'next/link';
import Icon from './Icon';
import { useQAUpdates } from './QAUpdatesProvider';
import styles from './QAStatus.module.css';

export default function DashboardLink({ mobile = false }: { mobile?: boolean }) {
  const { unread } = useQAUpdates();
  const message = unread ? `${unread} new ${unread === 1 ? 'reply' : 'replies'}` : '';
  return <Link href={unread ? '/dashboard#your-qa' : '/dashboard'} className={`dashboard-entry${unread ? ` ${styles.navUnread}` : ''}`} title={message || undefined} aria-label={unread ? `My dashboard, ${message}` : undefined}>
    <Icon name={mobile ? 'dashboard' : unread ? 'message' : 'bookmark'} size={mobile ? 18 : 16} />
    <span className={styles.navLabel}>{mobile ? 'Dashboard' : unread ? message : 'My dashboard'}</span>
    {mobile && unread > 0 && <span className="nav-count">{unread}</span>}
  </Link>;
}
