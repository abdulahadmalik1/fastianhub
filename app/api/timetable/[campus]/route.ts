import { PHASE_PRODUCTION_BUILD } from 'next/constants';
import { courseLinksFor, liveCampuses, loadTimetable } from '@/lib/timetable/data';
import { readLiveTimetable } from '@/lib/timetable/live';

// The latest timetable, read from FAST's sheet at most once a minute and shared
// with every visitor, exactly as FAST has it. If the sheet can't be read, the
// error keeps the last good response cached and the next request tries again.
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
  const timetable = process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD ? saved : await readLiveTimetable(campus, saved);
  return Response.json({ timetable, courseLinks: courseLinksFor(timetable) });
}
