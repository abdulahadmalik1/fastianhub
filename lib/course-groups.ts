import { isVisiblePaperFile } from '@/lib/paper-visibility.mjs';
import type { CampusId, CampusMetadata, CourseGroup } from '@/lib/papers';

// A course card without its file list: what the archive page shows before the
// campus's files have loaded.
export type CourseSummary = Omit<CourseGroup, 'files'>;

// One list for both the server (summaries) and the browser (full file lists),
// so the cards, their order and their counts are always identical.
export function buildCourseGroups(campus: CampusMetadata, campusId: CampusId): CourseGroup[] {
  const courses: CourseGroup[] = [];
  for (const semester of campus.semesters) {
    for (const course of semester.courses) {
      const files = course.files.filter(isVisiblePaperFile);
      if (files.length) courses.push({ course: course.course, semesterLabel: `Semester ${semester.semester}`, semesterNum: semester.semester, fileCount: files.length, files, campus: campusId });
    }
  }
  for (const group of campus.outlines || []) {
    for (const course of group.courses) {
      const files = course.files.filter(isVisiblePaperFile);
      if (files.length) courses.push({ course: `${course.course} (${group.group})`, outlineFolder: course.course, semesterLabel: `Outlines · ${group.group}`, semesterNum: 'outlines', fileCount: files.length, files, campus: campusId });
    }
  }
  return courses;
}

export function toCourseSummaries(groups: CourseGroup[]): CourseSummary[] {
  return groups.map(({ course, outlineFolder, semesterLabel, semesterNum, fileCount, campus }) =>
    outlineFolder === undefined
      ? { course, semesterLabel, semesterNum, fileCount, campus }
      : { course, outlineFolder, semesterLabel, semesterNum, fileCount, campus });
}
