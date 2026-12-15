import 'server-only';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { coursePageFor } from '@/lib/roadmap-links';
import type { Timetable } from './types';

export type TimetableCampus = {
  slug: string;
  name: string;
  /** Which part of the campus the timetable covers */
  coverage: string;
  live: boolean;
};

// Campuses get a page once their timetable is read automatically.
export const timetableCampuses: TimetableCampus[] = [
  { slug: 'islamabad', name: 'Islamabad', coverage: 'School of Computing', live: true },
  { slug: 'lahore', name: 'Lahore', coverage: 'School of Computing', live: false },
  { slug: 'karachi', name: 'Karachi', coverage: 'All programs', live: false },
];

export const liveCampuses = () => timetableCampuses.filter(campus => campus.live);

export function loadTimetable(slug: string): Timetable {
  return JSON.parse(readFileSync(join(process.cwd(), 'data', 'timetable', `${slug}.json`), 'utf8'));
}

/** Past-papers page for each course in the timetable (null when there isn't one). */
export function courseLinksFor(timetable: Timetable) {
  return timetable.courses.map(course => coursePageFor({ name: course.name, theory: 0, lab: 0 }) ?? null);
}

/** "13 December 2026, 6:30 pm" in Pakistan time. */
export function formatUpdated(iso: string) {
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(iso));
}
