import type { Timetable } from './types';

const ordinal = (n: number) => {
  const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

/** "Batch 2025 · 3rd semester" in Fall 2026. */
export function batchLabel(semester: string, batch: string) {
  const term = semester.match(/(Fall|Spring|Summer) (\d{4})/);
  if (!/^20\d{2}$/.test(batch)) return batch === 'MS' ? 'MS' : batch === 'PhD' ? 'PhD' : batch;
  if (!term) return `Batch ${batch}`;
  const n = (Number(term[2]) - Number(batch)) * 2 + (term[1] === 'Fall' ? 1 : 0);
  return n >= 1 && n <= 12 ? `Batch ${batch} · ${ordinal(n)} semester` : `Batch ${batch}`;
}

/** Batches students pick from: newest first, then MS and PhD. Repeat classes are only added by hand. */
export function pickableGroups(timetable: Timetable) {
  const order = (batch: string) => /^20\d{2}$/.test(batch) ? -Number(batch) : batch === 'MS' ? 1 : 2;
  return timetable.groups
    .map((group, index) => ({ ...group, index, key: `${group.batch}|${group.program}` }))
    .filter(group => group.batch !== 'Repeat' && group.batch !== 'Other')
    .sort((a, b) => order(a.batch) - order(b.batch) || a.program.localeCompare(b.program));
}

function sectionsIn(timetable: Timetable, groupIndex: number) {
  return new Set(timetable.classes.filter(c => c.group === groupIndex).flatMap(c => c.sections));
}

/** "CS-A", "CS-B"… (lab groups like "CS-A1" are listed by labGroups). */
export function sectionsOf(timetable: Timetable, groupIndex: number) {
  const all = sectionsIn(timetable, groupIndex);
  // In a BS program only its own sections ("CS-A" in BS CS); cross-listed electives are added by hand.
  const code = timetable.groups[groupIndex].program.match(/^BS\s+(\S+)/)?.[1];
  return [...all]
    .filter(s => s !== 'All' && !/^[A-D]-\d{3}$/.test(s) && !/[ ,&]/.test(s))
    .filter(s => !code || s.startsWith(`${code}-`))
    .filter(s => !(/\d$/.test(s) && all.has(s.slice(0, -1))))
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
}

/** "CS-A1", "CS-A2" for section "CS-A", when its labs are split. */
export function labGroups(timetable: Timetable, groupIndex: number, section: string) {
  return [...sectionsIn(timetable, groupIndex)]
    .filter(s => s.length === section.length + 1 && s.startsWith(section) && /\d$/.test(s))
    .sort();
}

// Short names for the lab picker's label; any other lab uses FAST's own short name ("OOP Lab").
const shortLabNames: Record<string, string> = { 'Functional English Lab': 'English lab' };

/** What the lab group picker is about, kept short: "English lab" when one lab is split, else "Lab group". */
export function labGroupLabel(timetable: Timetable, groupIndex: number, section: string) {
  const groups = new Set(labGroups(timetable, groupIndex, section));
  const courses = new Set(timetable.classes
    .filter(c => c.group === groupIndex && c.lab && c.sections.some(s => groups.has(s)))
    .map(c => c.course));
  if (courses.size !== 1) return 'Lab group';
  const course = timetable.courses[[...courses][0]];
  return course ? shortLabNames[course.name] ?? course.abbr : 'Lab group';
}
