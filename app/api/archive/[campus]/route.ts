import { campusOptions, type SupportedCampusId } from '@/lib/campuses';
import { getCampusArchive } from '@/lib/archive-data';

// One campus's file lists, generated at build time and served as a static file.
export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
  return campusOptions.map(campus => ({ campus: campus.id }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ campus: string }> }) {
  const { campus } = await params;
  return Response.json(getCampusArchive(campus as SupportedCampusId));
}
