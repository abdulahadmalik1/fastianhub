import type { MetadataRoute } from 'next';
import { campusOptions } from '@/lib/campuses';
import { isSiteIndexable, SITE_URL } from '@/lib/site-config';
import { getAnsweredQuestions } from '@/lib/qa-server';
import { qaPath } from '@/lib/qa-content';
import { getCourses } from '@/lib/courses';
import { roadmaps } from '@/lib/roadmaps';
import { liveCampuses, loadTimetable } from '@/lib/timetable/data';

// Keep the existing entries, but include newly published Q&A pages immediately.
export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!isSiteIndexable()) return [];

  // ── Existing non-Q&A pages (unchanged) ──────────────────────────────────────
  const staticPaths = [
    '/',
    '/dashboard',
    '/credits',
    '/motivation',
    '/gpa-calculator',
    '/fast-grading-system',
    '/roadmap',
    ...roadmaps.map(program => `/roadmap/${program.slug}`),
    ...campusOptions.map(campus => `/campus/${campus.slug}`),
  ];

  const staticEntries: MetadataRoute.Sitemap = staticPaths.map(path => ({
    url: new URL(path, SITE_URL).href,
  }));

  // ── Course pages ─────────────────────────────────────────────────────────────
  // Only courses with enough exam papers are indexable; thin ones stay out.
  // No lastmod: the archive is rebuilt on every deploy, so its date would not
  // show when a course really changed, and Google ignores inaccurate dates.
  const courseEntries: MetadataRoute.Sitemap = getCourses()
    .filter(course => course.indexable)
    .map(course => ({ url: new URL(`/courses/${course.slug}`, SITE_URL).href }));

  // ── Q&A section ──────────────────────────────────────────────────────────────
  // Only answered questions are indexable; unanswered drafts are excluded.
  const answeredQuestions = await getAnsweredQuestions();

  const qaEntries: MetadataRoute.Sitemap = [
    // /qa listing page
    { url: new URL('/qa', SITE_URL).href },
    // Individual answer pages
    ...answeredQuestions.map(q => ({
      url: new URL(qaPath(q.id), SITE_URL).href,
      ...(q.updatedAt ? { lastModified: q.updatedAt } : {}),
    })),
  ];

  // ── Timetables ───────────────────────────────────────────────────────────────
  // lastModified is when FAST's sheet last changed, so it is a real date.
  const timetables = liveCampuses().map(campus => ({ slug: campus.slug, changedAt: loadTimetable(campus.slug).changedAt }));
  const timetableEntries: MetadataRoute.Sitemap = [
    { url: new URL('/timetable', SITE_URL).href, lastModified: timetables.map(t => t.changedAt).sort().at(-1) },
    ...timetables.map(t => ({ url: new URL(`/timetable/${t.slug}`, SITE_URL).href, lastModified: t.changedAt })),
  ];

  return [...staticEntries, ...timetableEntries, ...courseEntries, ...qaEntries];
}
