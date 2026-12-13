import 'server-only';
import pastPapersData from '@/data/pastPapers.json';
import { campusOptions, type SupportedCampusId } from '@/lib/campuses';
import { buildCourseGroups, toCourseSummaries, type CourseSummary } from '@/lib/course-groups';
import { isVisiblePaperFile } from '@/lib/paper-visibility.mjs';
import type { CampusMetadata, PaperFile } from '@/lib/papers';

// Server side of the archive page. The browser gets course summaries in the
// page and each campus's file list separately (see /api/archive/[campus]).
const campuses = pastPapersData.campuses as unknown as Record<SupportedCampusId, CampusMetadata>;

// Changes whenever the data is regenerated, so browsers fetch fresh file lists.
export const archiveVersion = String(pastPapersData.lastGenerated);

export function getCourseSummaries(): Record<SupportedCampusId, CourseSummary[]> {
  return Object.fromEntries(campusOptions.map(campus => [campus.id, toCourseSummaries(buildCourseGroups(campuses[campus.id], campus.id))])) as Record<SupportedCampusId, CourseSummary[]>;
}

// Only the fields the archive page reads (CourseDetailsSheet and search).
function trimFile(file: PaperFile): PaperFile {
  const trimmed: Omit<PaperFile, 'size'> = { fileName: file.fileName, title: file.title, path: file.path, fileType: file.fileType };
  if (file.category) trimmed.category = file.category;
  if (file.badge) trimmed.badge = file.badge;
  else if (file.categoryLabel) trimmed.categoryLabel = file.categoryLabel;
  if (file.isSolution) trimmed.isSolution = true;
  return trimmed as PaperFile; // size is not shown on the archive page
}

type CourseFolder = { course: string; fileCount: number; files: PaperFile[] };
const trimCourse = (course: CourseFolder): CourseFolder => {
  const files = course.files.filter(isVisiblePaperFile).map(trimFile);
  return { course: course.course, fileCount: files.length, files };
};

export function getCampusArchive(id: SupportedCampusId): CampusMetadata {
  const campus = campuses[id];
  return {
    id: campus.id,
    name: campus.name,
    shortName: campus.shortName,
    totalFiles: campus.totalFiles,
    semesters: campus.semesters.map(semester => ({ semester: semester.semester, courses: semester.courses.map(trimCourse) })),
    outlines: campus.outlines?.map(group => ({ group: group.group, courses: group.courses.map(trimCourse) })),
  };
}
