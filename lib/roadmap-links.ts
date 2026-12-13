import 'server-only';
import { courseDefinitions } from '@/lib/course-catalog';
import { getCourses } from '@/lib/courses';
import { isElectiveSlot, type RoadmapCourse } from '@/lib/roadmaps';

const normalize = (name: string) => name.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');

let cache: { byName: Map<string, string>; byCode: Map<string, string> } | null = null;

// Course pages with enough papers to be indexed, found by name, folder name or code.
function lookup() {
  if (cache) return cache;
  const byName = new Map<string, string>();
  const byCode = new Map<string, string>();
  for (const course of getCourses()) {
    if (!course.indexable) continue;
    byName.set(normalize(course.name), course.slug);
    for (const folder of courseDefinitions[course.slug]?.folders ?? []) if (!byName.has(normalize(folder))) byName.set(normalize(folder), course.slug);
    if (course.code) byCode.set(course.code, course.slug);
  }
  return cache = { byName, byCode };
}

export function coursePageFor(course: RoadmapCourse) {
  if (isElectiveSlot(course.name)) return undefined;
  const { byName, byCode } = lookup();
  const slug = byName.get(normalize(course.name)) ?? byName.get(normalize(course.name.replace(/ Lab$/, ''))) ?? (course.code ? byCode.get(course.code) : undefined);
  return slug ? `/courses/${slug}` : undefined;
}
