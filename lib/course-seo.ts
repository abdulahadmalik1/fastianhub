import { courseDisplayName, type CoursePage } from './courses';

// Search wording for course pages, based on Google autocomplete in Pakistan
// (Dec 2026): students search "fast oop past papers", "fast dsa past papers",
// "fast past papers mids" and "with solutions".

const campusNames: Record<string, string> = { islamabad: 'Islamabad', karachi: 'Karachi', lahore: 'Lahore', cfd: 'CFD' };

// Extra names students use that are not part of the course's abbreviation.
const searchAliases: Record<string, string[]> = {
  'data-structures': ['DSA'],
  'database-systems': ['DBMS'],
};

// Abbreviations too vague to lead a title ("CA", "IS"); the full name leads instead.
const vagueAbbreviations = new Set(['AP', 'CA', 'CC', 'CMS', 'CPS', 'DE', 'DL', 'DW', 'EW', 'EIS', 'IS', 'ISE', 'LA', 'NC', 'NS', 'PP', 'SET', 'SM', 'SPMM', 'ST', 'Web Eng']);

const TITLE_LIMIT = 70;

function listJoin(items: string[], last = 'and') {
  return items.length < 3 ? items.join(` ${last} `) : `${items.slice(0, -1).join(', ')} ${last} ${items.at(-1)}`;
}

function plural(count: number, one: string, many = `${one}s`) {
  return `${count} ${count === 1 ? one : many}`;
}

export function isOutlineOnly(course: CoursePage) {
  return course.papers.every(paper => paper.category === 'outline');
}

function leadAbbreviation(course: CoursePage) {
  return course.abbr.split(' / ').find(short => short && !vagueAbbreviations.has(short)) ?? '';
}

// The exam types this page really has, e.g. "Finals, Mids & Quizzes".
function examTypes(course: CoursePage) {
  const types = [course.counts.finals && 'Finals', course.counts.sessionals && 'Mids', course.counts.quizzes && 'Quizzes'].filter(Boolean) as string[];
  return listJoin(types, '&');
}

export function courseTitle(course: CoursePage) {
  const display = courseDisplayName(course);
  if (isOutlineOnly(course)) return `FAST ${display} Course Outlines | FastianHub`;
  // Lead with the words students type: the abbreviation when it is a common
  // one, otherwise the full name. Then the full name or the exam types, while
  // the title stays short enough to show whole in results.
  const short = leadAbbreviation(course);
  const lead = `${short || course.name} Past Papers FAST NUCES`;
  const tail = [short && course.name, examTypes(course)].find(text => text && `${lead} – ${text}`.length <= TITLE_LIMIT);
  return tail ? `${lead} – ${tail}` : lead;
}

export function courseDescription(course: CoursePage) {
  const display = courseDisplayName(course);
  const campuses = listJoin(course.campuses.map(campus => campusNames[campus.id]), '&');
  if (isOutlineOnly(course)) return `Browse and download FAST NUCES ${display} course outlines from ${campuses}.`;

  // "Data Structures (DS/DSA, CS2001)": every name students search by.
  const names = [...course.abbr.split(' / ').filter(Boolean), ...(searchAliases[course.slug] ?? [])]
    .filter(name => !course.name.toLowerCase().startsWith(name.toLowerCase()));
  const tags = [names.join('/'), course.code].filter(Boolean).join(', ');
  const subject = tags ? `${course.name} (${tags})` : course.name;

  const { finals, sessionals, quizzes, solutions, total } = course.counts;
  const exams = [finals && plural(finals, 'final'), sessionals && `${plural(sessionals, 'mid', 'mids')} (${sessionals === 1 ? 'sessional' : 'sessionals'})`, quizzes && plural(quizzes, 'quiz', 'quizzes')].filter(Boolean) as string[];
  const years = course.years && (course.years.from === course.years.to ? `${course.years.from}` : `${course.years.from}–${course.years.to}`);

  // The course and its exam counts first: snippets are cut at about 160 characters.
  let text = `${subject} past papers from FAST NUCES: ${exams.length ? listJoin(exams) : plural(total, 'file')}${years ? `, ${years}` : ''}.`;
  if (solutions) text += ` ${plural(solutions, 'solution')} included.`;
  text += ` ${campuses} ${course.campuses.length === 1 ? 'campus' : 'campuses'}.`;
  if (course.papers.some(paper => paper.category === 'outline')) text += ' Course outline too.';
  return text;
}
