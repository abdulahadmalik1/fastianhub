// FAST-NUCES grading rules, from nu.edu.pk/Student/Grading and the
// "Academic Rules and Regulations" in Prospectus 2026. Checked 13 Dec 2026.

export const GRADING_SOURCE_URL = 'https://www.nu.edu.pk/Student/Grading';
export const RULES_SOURCE_URL = 'https://www.nu.edu.pk/Admissions/ProspectusUpload/Academic%20Rules%20and%20Regulations.pdf';
export const STUDY_PLANS_SOURCE_URL = 'https://www.nu.edu.pk/Admissions/Prospectus';
export const RULES_CHECKED = '13 December 2026';

export type Grade = 'A+' | 'A' | 'A-' | 'B+' | 'B' | 'B-' | 'C+' | 'C' | 'C-' | 'D+' | 'D' | 'F' | 'FA' | 'W' | 'I';

// null: shown on the transcript but not used in SGPA or CGPA.
export const gradePoints: Record<Grade, number | null> = {
  'A+': 4, A: 4, 'A-': 3.67, 'B+': 3.33, B: 3, 'B-': 2.67, 'C+': 2.33, C: 2, 'C-': 1.67, 'D+': 1.33, D: 1, F: 0, FA: 0, W: null, I: null,
};

export const grades = Object.keys(gradePoints) as Grade[];

// Official interpretation for BS and BBA programs.
export const gradeTable: { grade: Grade; points: string; meaning: string }[] = [
  { grade: 'A+', points: '4.00', meaning: 'Excellent' },
  { grade: 'A', points: '4.00', meaning: 'Excellent' },
  { grade: 'A-', points: '3.67', meaning: 'Very Good' },
  { grade: 'B+', points: '3.33', meaning: 'Very Good' },
  { grade: 'B', points: '3.00', meaning: 'Good' },
  { grade: 'B-', points: '2.67', meaning: 'Average' },
  { grade: 'C+', points: '2.33', meaning: 'Below Average' },
  { grade: 'C', points: '2.00', meaning: 'Adequate' },
  { grade: 'C-', points: '1.67', meaning: 'Pass' },
  { grade: 'D+', points: '1.33', meaning: 'Pass' },
  { grade: 'D', points: '1.00', meaning: 'Pass' },
  { grade: 'F', points: '0.00', meaning: 'Fail' },
  { grade: 'FA', points: '0.00', meaning: 'Fail (attendance shortage)' },
  { grade: 'W', points: '—', meaning: 'Withdrawn, not counted' },
  { grade: 'I', points: '—', meaning: 'Incomplete, not counted (becomes F if not cleared)' },
];

export const MIN_CGPA_BS = 2;
export const DEANS_LIST_MIN = 3.5;

export type GradedCourse = { credits: number; grade: Grade | '' };

// Credit-weighted average of the courses that count. Courses without a grade,
// or with W or I, are left out.
export function semesterTotals(courses: GradedCourse[]) {
  let credits = 0;
  let points = 0;
  for (const course of courses) {
    const value = course.grade ? gradePoints[course.grade] : null;
    if (value === null || !(course.credits > 0)) continue;
    credits += course.credits;
    points += value * course.credits;
  }
  return { credits, points, gpa: credits ? points / credits : null };
}

// FAST keeps only the most recent attempt of a repeated course, even if it is
// lower, so the old attempt's credits and points leave the previous totals.
export function cumulative(previousCgpa: number, previousCredits: number, current: { credits: number; points: number }, removed: { credits: number; points: number }) {
  const credits = previousCredits - removed.credits + current.credits;
  const points = previousCgpa * previousCredits - removed.points + current.points;
  return credits > 0 ? { credits, cgpa: Math.max(0, Math.min(4, points / credits)) } : null;
}

// The semester GPA needed next term to reach a target CGPA.
export function requiredGpa(currentCgpa: number, completedCredits: number, target: number, nextCredits: number) {
  if (!(nextCredits > 0)) return null;
  return (target * (completedCredits + nextCredits) - currentCgpa * completedCredits) / nextCredits;
}

// FAST publishes no official GPA-to-percentage formula. This is the simple
// proportional estimate many forms accept: percentage = GPA / 4 × 100.
export const gpaToPercentage = (gpa: number) => (gpa / 4) * 100;
export const percentageToGpa = (percentage: number) => (percentage / 100) * 4;

// Rounds like a transcript (two decimals) without floating point noise.
export const formatGpa = (value: number) => (Math.round((value + Number.EPSILON) * 100) / 100).toFixed(2);

export function standing(gpa: number) {
  if (gpa >= 4) return "Rector's List (SGPA 4.00)";
  if (gpa >= DEANS_LIST_MIN) return "Dean's List of Honours (SGPA 3.50–3.99)";
  return null;
}

export function honours(cgpa: number) {
  if (cgpa >= 3.9) return 'Summa Cum Laude (CGPA 3.90–4.00)';
  if (cgpa >= 3.75) return 'Magna Cum Laude (CGPA 3.75–3.89)';
  if (cgpa >= 3.6) return 'Cum Laude (CGPA 3.60–3.74)';
  return null;
}
