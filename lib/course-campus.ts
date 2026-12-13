// Carries the campus a student was browsing from a course card to the course
// page, so course URLs stay clean (one URL per course, no hash or query).
const KEY = 'fastianhub_course_campus';
type Remembered = { slug: string; campus: string; type: 'all' | 'lab' | 'outline' };

export function rememberCourseCampus(slug: string, campus: string, type: Remembered['type']) {
  try { sessionStorage.setItem(KEY, JSON.stringify({ slug, campus, type } satisfies Remembered)); } catch { /* The page opens on all campuses. */ }
}

// Read once: a later visit to the same course starts on all campuses again.
export function takeCourseCampus(slug: string): Remembered | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(KEY) || 'null') as Remembered | null;
    sessionStorage.removeItem(KEY);
    return value?.slug === slug ? value : null;
  } catch { return null; }
}
