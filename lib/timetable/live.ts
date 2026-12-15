import 'server-only';
import { ISLAMABAD_SHEET_ID, parseIslamabad } from './islamabad';
import { fetchSpreadsheet } from './sheet-html';
import type { Timetable } from './types';

/**
 * Reads a campus's timetable straight from FAST's sheet, exactly as FAST has it:
 * dead week, exam week (no classes) and so on included. Throws only when the
 * sheet can't be read or understood, so callers keep the last good copy.
 */
export async function readLiveTimetable(slug: string, saved: Timetable): Promise<Timetable> {
  if (slug !== 'islamabad') throw new Error(`No live reader for ${slug}`);
  // Each semester FAST makes a new sheet: its id can be set in Vercel without a code change.
  const sheet = await fetchSpreadsheet(process.env.ISLAMABAD_SHEET_ID || ISLAMABAD_SHEET_ID);
  const timetable = parseIslamabad(sheet, saved);
  if (timetable.classes.length && !timetable.groups.some(g => /^20\d{2}$/.test(g.batch))) {
    throw new Error('Could not read the batches in FAST\'s sheet');
  }
  // No classes at all (e.g. exam week): keep the batch and section lists so students' choices still work.
  if (!timetable.classes.length) return { ...timetable, groups: saved.groups, rooms: saved.rooms, courses: [] };
  return timetable;
}
