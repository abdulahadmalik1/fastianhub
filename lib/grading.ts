// FAST-NUCES grading policy for undergraduate courses ("NUCES Grading Policy
// w.e.f. Spring 2020"). Each instructor uses either the absolute or the
// relative scheme and names it in the course outline. Totals are rounded to
// the nearest whole percentage before a grade is given.

export type LetterGrade = 'A+' | 'A' | 'A-' | 'B+' | 'B' | 'B-' | 'C+' | 'C' | 'C-' | 'D+' | 'D' | 'F';
export type Cutoff = { grade: LetterGrade; from: number };

// Lowest grade first.
const ladder: Exclude<LetterGrade, 'F'>[] = ['D', 'D+', 'C-', 'C', 'C+', 'B-', 'B', 'B+', 'A-', 'A', 'A+'];

// Absolute scheme: fixed bands, highest first.
export const absoluteCutoffs: Cutoff[] = [
  { grade: 'A+', from: 90 }, { grade: 'A', from: 86 }, { grade: 'A-', from: 82 }, { grade: 'B+', from: 78 },
  { grade: 'B', from: 74 }, { grade: 'B-', from: 70 }, { grade: 'C+', from: 66 }, { grade: 'C', from: 62 },
  { grade: 'C-', from: 58 }, { grade: 'D+', from: 54 }, { grade: 'D', from: 50 },
];

// The grade given to a student at the Modified Class Average.
export function gradeOnMca(mca: number): LetterGrade {
  const rounded = Math.round(mca);
  return rounded < 50 ? 'C+' : rounded < 65 ? 'B-' : 'B';
}

// Relative scheme: the rounded MCA is the middle of its grade, and every grade
// spans 5 percentage points from there. 50% always passes, 90% always gets
// an A, passing below 30% or an A below 65% needs HOD approval, so the
// policy's own table never shows those. Highest grade first.
export function relativeCutoffs(mca: number): Cutoff[] {
  const rounded = Math.round(mca);
  const anchor = ladder.indexOf(gradeOnMca(rounded) as Exclude<LetterGrade, 'F'>);
  const start = new Map(ladder.map((grade, index) => [grade, rounded - 2 + 5 * (index - anchor)]));
  const a = Math.max(65, Math.min(start.get('A')!, 90));
  start.set('A', a);
  start.set('A+', a + 5);
  start.set('D', Math.min(start.get('D')!, 50));
  const result: Cutoff[] = [];
  for (const grade of [...ladder].reverse()) {
    const from = Math.max(30, start.get(grade)!);
    // A grade squeezed out by a higher one (same or higher start) disappears.
    if (result.length && from >= result[result.length - 1].from) continue;
    result.push({ grade, from });
  }
  return result;
}

export function gradeFor(percentage: number, cutoffs: Cutoff[]): LetterGrade {
  const rounded = Math.round(percentage);
  return cutoffs.find(cutoff => rounded >= cutoff.from)?.grade ?? 'F';
}

// The range of whole percentages for each grade, for display.
export function ranges(cutoffs: Cutoff[]) {
  return [
    ...cutoffs.map((cutoff, index) => ({ grade: cutoff.grade, range: index === 0 ? `${cutoff.from}% or more` : cutoff.from === cutoffs[index - 1].from - 1 ? `${cutoff.from}%` : `${cutoff.from}–${cutoffs[index - 1].from - 1}%` })),
    { grade: 'F' as const, range: `${cutoffs[cutoffs.length - 1].from - 1}% or less` },
  ];
}

// The worked examples printed in the policy (rounded MCA, then the starting
// percentage of each grade from D up to A+; null where the grade is skipped).
export const policyExamples: { mca: number; starts: (number | null)[] }[] = [
  { mca: 40, starts: [null, null, 30, 33, 38, 43, 48, 53, 58, 65, 70] },
  { mca: 46, starts: [null, 30, 34, 39, 44, 49, 54, 59, 64, 69, 74] },
  { mca: 53, starts: [30, 31, 36, 41, 46, 51, 56, 61, 66, 71, 76] },
  { mca: 59, starts: [32, 37, 42, 47, 52, 57, 62, 67, 72, 77, 82] },
  { mca: 68, starts: [36, 41, 46, 51, 56, 61, 66, 71, 76, 81, 86] },
  { mca: 75, starts: [43, 48, 53, 58, 63, 68, 73, 78, 83, 88, 93] },
  { mca: 84, starts: [50, 57, 62, 67, 72, 77, 82, 87, null, 90, 95] },
];
export const exampleGrades = ladder;
