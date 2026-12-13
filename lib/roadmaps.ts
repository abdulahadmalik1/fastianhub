import { studyPlanCourses, studyPlans, type GpaCourse } from '@/lib/gpa-study-plans';

// Program roadmaps built from the same Prospectus 2026 study plans as the GPA
// calculator. Campuses come from FAST's "Programs Offered" page
// (nu.edu.pk/Admissions/Programs), checked 14 December 2026.
export const PROGRAMS_SOURCE_URL = 'https://www.nu.edu.pk/Admissions/Programs';
export const ROADMAPS_CHECKED = '14 December 2026';

export type School = 'Computing' | 'Business' | 'Engineering';
export type CampusCode = 'ISB' | 'LHR' | 'KHI' | 'CFD' | 'PWR' | 'MTN';

export const campusNames: Record<CampusCode, { name: string; slug?: string }> = {
  ISB: { name: 'Islamabad', slug: 'islamabad' },
  LHR: { name: 'Lahore', slug: 'lahore' },
  KHI: { name: 'Karachi', slug: 'karachi' },
  CFD: { name: 'Chiniot-Faisalabad', slug: 'chiniot-faisalabad' },
  PWR: { name: 'Peshawar' },
  MTN: { name: 'Multan' },
};
export const campusOrder: CampusCode[] = ['ISB', 'LHR', 'KHI', 'CFD', 'PWR', 'MTN'];

type ProgramInfo = {
  slug: string;
  plan: string; // the study plan's name in gpa-study-plans
  name: string; // FAST's official name
  short: string; // how students say it
  abbr: string; // the degree code students search for
  school: School;
  campuses: CampusCode[];
  officialUrl: string;
  internship?: string; // its course name in the catalogue
};

const programInfo: ProgramInfo[] = [
  { slug: 'bs-computer-science', plan: 'BS Computer Science', name: 'Bachelor of Science (Computer Science)', short: 'BS Computer Science', abbr: 'BSCS', school: 'Computing', campuses: ['ISB', 'LHR', 'KHI', 'CFD', 'PWR', 'MTN'], officialUrl: 'https://www.nu.edu.pk/Program/BS(CS)', internship: 'Computing Internship' },
  { slug: 'bs-software-engineering', plan: 'BS Software Engineering', name: 'Bachelor of Science (Software Engineering)', short: 'BS Software Engineering', abbr: 'BSSE', school: 'Computing', campuses: ['ISB', 'LHR', 'KHI', 'CFD', 'PWR', 'MTN'], officialUrl: 'https://www.nu.edu.pk/Program/BS(SE)', internship: 'Computing Internship' },
  { slug: 'bs-artificial-intelligence', plan: 'BS Artificial Intelligence', name: 'Bachelor of Science (Artificial Intelligence)', short: 'BS Artificial Intelligence', abbr: 'BSAI', school: 'Computing', campuses: ['ISB', 'LHR', 'KHI', 'CFD', 'PWR', 'MTN'], officialUrl: 'https://www.nu.edu.pk/Program/BS(AI)', internship: 'Computing Internship' },
  { slug: 'bs-data-science', plan: 'BS Data Science', name: 'Bachelor of Science (Data Science)', short: 'BS Data Science', abbr: 'BSDS', school: 'Computing', campuses: ['ISB', 'LHR', 'KHI'], officialUrl: 'https://www.nu.edu.pk/Program/BS(DS)', internship: 'Computing Internship' },
  { slug: 'bs-cyber-security', plan: 'BS Cyber Security', name: 'Bachelor of Science (Cyber Security)', short: 'BS Cyber Security', abbr: 'BSCY', school: 'Computing', campuses: ['ISB', 'LHR', 'KHI'], officialUrl: 'https://www.nu.edu.pk/Program/BS(CY)', internship: 'Computing Internship' },
  { slug: 'bba', plan: 'Bachelor of Business Administration (BBA)', name: 'Bachelor of Business Administration', short: 'BBA', abbr: 'BBA', school: 'Business', campuses: ['ISB', 'LHR', 'CFD'], officialUrl: 'https://www.nu.edu.pk/Program/BBA', internship: 'Internship' },
  { slug: 'bs-accounting-and-finance', plan: 'BS Accounting and Finance', name: 'Bachelor of Science (Accounting and Finance)', short: 'BS Accounting and Finance', abbr: 'BSAF', school: 'Business', campuses: ['ISB', 'LHR'], officialUrl: 'https://www.nu.edu.pk/Program/BS(AF)', internship: 'Internship' },
  { slug: 'bs-business-analytics', plan: 'BS Business Analytics', name: 'Bachelor of Science (Business Analytics)', short: 'BS Business Analytics', abbr: 'BSBA', school: 'Business', campuses: ['ISB', 'LHR', 'KHI', 'CFD', 'MTN'], officialUrl: 'https://www.nu.edu.pk/Program/BS(BA)', internship: 'Internship' },
  { slug: 'bs-financial-technology', plan: 'BS Financial Technology', name: 'Bachelor of Science (Financial Technology)', short: 'BS FinTech', abbr: 'BSFT', school: 'Business', campuses: ['ISB', 'LHR', 'KHI', 'CFD'], officialUrl: 'https://www.nu.edu.pk/Program/BS(FinTech)', internship: 'Internship' },
  { slug: 'bs-computer-engineering', plan: 'BS Computer Engineering', name: 'Bachelor of Science (Computer Engineering)', short: 'BS Computer Engineering', abbr: 'BSCE', school: 'Engineering', campuses: ['ISB', 'LHR', 'KHI', 'CFD', 'PWR'], officialUrl: 'https://www.nu.edu.pk/Program/BS(CE)' },
  { slug: 'bs-electrical-engineering', plan: 'BS Electrical Engineering', name: 'Bachelor of Science (Electrical Engineering)', short: 'BS Electrical Engineering', abbr: 'BSEE', school: 'Engineering', campuses: ['ISB', 'LHR', 'KHI', 'CFD'], officialUrl: 'https://www.nu.edu.pk/Program/BS(EE)' },
  { slug: 'bs-civil-engineering', plan: 'BS Civil Engineering', name: 'Bachelor of Science (Civil Engineering)', short: 'BS Civil Engineering', abbr: 'BSCV', school: 'Engineering', campuses: ['LHR'], officialUrl: 'https://www.nu.edu.pk/Program/BS(CV)' },
];

// One row per course as FAST prints it: theory and its lab together ("3+1").
export type RoadmapCourse = { name: string; code?: string; theory: number; lab: number };
export type RoadmapSemester = { number: number; courses: RoadmapCourse[]; credits: number };
export type Roadmap = ProgramInfo & { semesters: RoadmapSemester[]; planCredits: number; internshipCredits: number; totalCredits: number };

function semesterRows(courses: GpaCourse[]): RoadmapCourse[] {
  const labs = new Map(courses.filter(course => / Lab$/.test(course.name)).map(course => [course.name.replace(/ Lab$/, ''), course]));
  const rows: RoadmapCourse[] = [];
  for (const course of courses) {
    const isLab = / Lab$/.test(course.name);
    if (isLab && courses.some(other => other.name === course.name.replace(/ Lab$/, ''))) continue; // shown with its theory course
    const lab = isLab ? undefined : labs.get(course.name);
    rows.push({ name: course.name, code: course.code, theory: isLab ? 0 : course.credits, lab: isLab ? course.credits : lab?.credits ?? 0 });
  }
  return rows;
}

export const roadmaps: Roadmap[] = programInfo.map(info => {
  const plan = studyPlans.find(candidate => candidate.name === info.plan);
  if (!plan) throw new Error(`No study plan named ${info.plan}`);
  const semesters = plan.semesters.map((indices, index) => {
    const courses = indices.map(i => studyPlanCourses[i]);
    return { number: index + 1, courses: semesterRows(courses), credits: courses.reduce((sum, course) => sum + course.credits, 0) };
  });
  const planCredits = semesters.reduce((sum, semester) => sum + semester.credits, 0);
  const internshipCredits = info.internship ? studyPlanCourses.find(course => course.name === info.internship)?.credits ?? 0 : 0;
  return { ...info, semesters, planCredits, internshipCredits, totalCredits: planCredits + internshipCredits };
});

export const schools: School[] = ['Computing', 'Business', 'Engineering'];

export function getRoadmap(slug: string) {
  return roadmaps.find(roadmap => roadmap.slug === slug);
}

export const formatCredits = (course: RoadmapCourse) => course.lab ? `${course.theory}+${course.lab}` : `${course.theory}`;

export const ordinal = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;

// Generic placeholders ("CS Elective I", "Natural Science Elective") are slots,
// not courses, so they get no past-paper link.
export const isElectiveSlot = (name: string) => /elective/i.test(name);
