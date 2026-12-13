import pastPapersData from '@/data/pastPapers.json';
import { campusOptions, type SupportedCampusId } from './campuses';
import { courseDefinitions, courseSlugForFolder } from './course-catalog';
import type { CampusMetadata, PaperFile } from './papers';
import { isVisiblePaperFile } from './paper-visibility.mjs';

// Builds the cross-campus course pages from the archive. Server-only: it reads
// the whole archive, and pages pass a single course's files to the client.

export type CoursePaper = {
  title: string;
  path: string;
  campus: SupportedCampusId;
  category: NonNullable<PaperFile['category']>;
  label: string;
  isSolution: boolean;
  fileType: string;
};

export type CourseCampus = { id: SupportedCampusId; name: string; semester: number | null; files: number };

export type CoursePage = {
  slug: string;
  name: string;
  abbr: string;
  code?: string;
  semester: number | null;
  campuses: CourseCampus[];
  papers: CoursePaper[];
  counts: { finals: number; sessionals: number; quizzes: number; exams: number; solutions: number; total: number };
  // Oldest and newest exam year found in the file names, when they can be read.
  years: { from: number; to: number } | null;
  indexable: boolean;
};

// A page goes to Google only with enough real exam papers to be worth a visit.
export const MIN_INDEXABLE_EXAMS = 3;

const campuses = pastPapersData.campuses as unknown as Record<string, CampusMetadata>;
const categoryOrder: CoursePaper['category'][] = ['final', 'sessional', 'quiz', 'assignment', 'project', 'lab', 'outline', 'book_notes', 'additional'];
// Years after the archive was generated come from file numbering, not dates.
const latestYear = new Date(pastPapersData.lastGenerated).getFullYear() || new Date().getFullYear();
const categoryLabels: Record<CoursePaper['category'], string> = { final: 'Final', sessional: 'Sessional', quiz: 'Quiz', assignment: 'Assignment', project: 'Project', lab: 'Lab', outline: 'Outline', book_notes: 'Notes', additional: 'Resource' };

// Reads "Fall-2023", "SP25", "24F" or "F23" from a title or path; 0 when unknown.
function paperYear(paper: Pick<CoursePaper, 'title' | 'path'>) {
  const text = `${paper.title} ${paper.path}`;
  const full = [...text.matchAll(/(?:^|\D)(20[0-3]\d)(?!\d)/g)].map(match => Number(match[1]));
  if (full.length) return Math.max(...full);
  const short = text.match(/\b(?:spring|fall|summer|sp|fa|su|s|f)[-_ ]?(\d{2})\b|\b(\d{2})(?:f|s|sp|fa)\b/i);
  const year = short ? Number(short[1] ?? short[2]) : 0;
  return year >= 10 && year <= 39 ? 2000 + year : 0;
}

function buildCourses(): CoursePage[] {
  const pages = new Map<string, CoursePage & { semesterWeights: Map<number, number> }>();
  for (const option of campusOptions) {
    const campus = campuses[option.id];
    if (!campus) continue;
    const outlines = (campus.outlines ?? []).map(group => ({
      semester: Number(group.group.match(/^Semester-(\d+)$/i)?.[1]) || null,
      courses: group.courses,
      outline: true,
    }));
    for (const semester of [...campus.semesters, ...outlines]) for (const course of semester.courses) {
      const isOutline = 'outline' in semester;
      const slug = courseSlugForFolder(course.course);
      const files = course.files.filter(isVisiblePaperFile);
      if (!slug || !files.length) continue;
      const definition = courseDefinitions[slug];
      let page = pages.get(slug);
      if (!page) {
        page = {
          slug, name: definition?.name ?? course.course.replace(/\s*\([^)]*\)\s*/g, ' ').trim(), abbr: definition?.abbr ?? '', code: definition?.code,
          semester: semester.semester, campuses: [], papers: [], counts: { finals: 0, sessionals: 0, quizzes: 0, exams: 0, solutions: 0, total: 0 }, years: null, indexable: false, semesterWeights: new Map(),
        };
        pages.set(slug, page);
      }
      const existing = page.campuses.find(entry => entry.id === option.id);
      if (existing) existing.files += files.length;
      else page.campuses.push({ id: option.id, name: option.name, semester: semester.semester, files: files.length });
      if (!isOutline && semester.semester !== null) {
        page.semesterWeights.set(semester.semester, (page.semesterWeights.get(semester.semester) ?? 0) + files.length);
      }
      for (const file of files) {
        // Outline filenames sometimes contain lab or exam keywords.
        const category = isOutline ? 'outline' : file.category ?? 'additional';
        page.papers.push({ title: file.title || file.fileName, path: file.path, campus: option.id, category, label: categoryLabels[category], isSolution: !!file.isSolution, fileType: file.fileType });
      }
    }
  }

  return [...pages.values()].map(({ semesterWeights, ...page }) => {
    const count = (category: CoursePaper['category']) => page.papers.filter(paper => paper.category === category).length;
    const counts = { finals: count('final'), sessionals: count('sessional'), quizzes: count('quiz'), exams: 0, solutions: page.papers.filter(paper => paper.isSolution).length, total: page.papers.length };
    counts.exams = counts.finals + counts.sessionals + counts.quizzes;
    const examYears = page.papers.filter(paper => paper.category === 'final' || paper.category === 'sessional' || paper.category === 'quiz')
      .map(paperYear).filter(year => year >= 2000 && year <= latestYear);
    const years = examYears.length ? { from: Math.min(...examYears), to: Math.max(...examYears) } : null;
    // Exams first; within a type, the newest year first.
    const papers = [...page.papers].sort((a, b) => categoryOrder.indexOf(a.category) - categoryOrder.indexOf(b.category) || paperYear(b) - paperYear(a) || a.title.localeCompare(b.title, 'en', { numeric: true }));
    const semester = [...semesterWeights.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? page.semester;
    return { ...page, papers, counts, years, semester, indexable: counts.exams >= MIN_INDEXABLE_EXAMS };
  }).sort((a, b) => b.counts.exams - a.counts.exams);
}

let cache: CoursePage[] | undefined;
export function getCourses() {
  cache ??= buildCourses();
  return cache;
}

export function getCourse(slug: string) {
  return getCourses().find(course => course.slug === slug);
}

export function courseDisplayName(course: Pick<CoursePage, 'name' | 'abbr'>) {
  const short = course.abbr.split(' / ')[0];
  return short && !course.name.toLowerCase().startsWith(short.toLowerCase()) ? `${course.name} (${short})` : course.name;
}

// The courses listed after this one in its semester, wrapping around. Every
// indexable course is then linked from other course pages, not only the
// largest ones, which already have links from the homepage and campus pages.
export function relatedCourses(course: CoursePage, limit = 6) {
  const peers = getCourses().filter(other => other.indexable && other.semester === course.semester);
  const start = peers.findIndex(other => other.slug === course.slug);
  const ring = start < 0 ? peers : [...peers.slice(start + 1), ...peers.slice(0, start)];
  return ring.filter(other => other.slug !== course.slug).slice(0, limit);
}
