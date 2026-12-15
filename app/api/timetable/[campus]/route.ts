import { PHASE_PRODUCTION_BUILD } from 'next/constants';
import { courseLinksFor, liveCampuses, loadTimetable } from '@/lib/timetable/data';
import { IncompleteSheetError, readLiveTimetable } from '@/lib/timetable/live';

// The latest timetable, read from FAST's sheet at most once a minute and shared
// with every visitor. If the sheet can't be reached, the error keeps the last
// good response cached and the next request tries again. If it was read but isn't
// a full week (dead week, a half-made edit), the last full timetable is sent,
// marked "held" so the page can say so.
export const dynamic = 'force-static';
export const revalidate = 60;
export const dynamicParams = false;

export function generateStaticParams() {
  return liveCampuses().map(campus => ({ campus: campus.slug }));
}

export async function GET(_request: Request, context: { params: Promise<{ campus: string }> }) {
  const { campus } = await context.params;
  const saved = loadTimetable(campus);
  // The build uses the saved copy, so a slow sheet can never break a deploy.
  if (process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD) return Response.json({ timetable: saved, courseLinks: courseLinksFor(saved) });
  try {
    const timetable = await readLiveTimetable(campus, saved);
    return Response.json({ timetable, courseLinks: courseLinksFor(timetable) });
  } catch (error) {
    if (!(error instanceof IncompleteSheetError)) throw error;
    console.warn(error.message);
    return Response.json({ timetable: saved, courseLinks: courseLinksFor(saved), held: true });
  }
}
