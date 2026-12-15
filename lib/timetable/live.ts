import 'server-only';
import { ISLAMABAD_SHEET_ID, looksComplete, parseIslamabad } from './islamabad';
import { fetchSpreadsheet } from './sheet-html';
import type { Timetable } from './types';

/** FAST's sheet was read but isn't a full teaching week (dead week, a half-made edit…). */
export class IncompleteSheetError extends Error {}

/**
 * Reads a campus's timetable straight from FAST's sheet. Throws instead of
 * returning anything that looks broken (a half-edited sheet, a missing day,
 * far fewer classes than before), so callers keep showing the last good copy.
 */
export async function readLiveTimetable(slug: string, saved: Timetable): Promise<Timetable> {
  if (slug !== 'islamabad') throw new Error(`No live reader for ${slug}`);
  // Each semester FAST makes a new sheet: its id can be set in Vercel without a code change.
  const sheet = await fetchSpreadsheet(process.env.ISLAMABAD_SHEET_ID || ISLAMABAD_SHEET_ID);
  const timetable = parseIslamabad(sheet, saved);
  const problems = looksComplete(timetable);
  // Same semester but under 60% of the classes: most likely FAST is mid-edit.
  if (timetable.semester === saved.semester && timetable.classes.length < saved.classes.length * 0.6) {
    problems.push(`only ${timetable.classes.length} classes, was ${saved.classes.length}`);
  }
  if (problems.length) throw new IncompleteSheetError(`Kept the last full timetable: ${problems.join('; ')}`);
  return timetable;
}
