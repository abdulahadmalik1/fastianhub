// The shape every campus's timetable is converted into. Each campus has its own
// reader (Google Sheet, Excel file…) but the pages only ever see this.

export type TimetableGroup = {
  /** "2026", "2025"…, or "MS", "PhD", "Repeat" */
  batch: string;
  /** "BS CS", "MS (AI)"… */
  program: string;
  color: string;
};

export type TimetableClass = {
  /** 0 = Monday … 5 = Saturday */
  day: number;
  /** Minutes after midnight */
  start: number;
  end: number;
  /** Index into Timetable.courses */
  course: number;
  /** Index into Timetable.groups */
  group: number;
  /** "CS-A", "CS-A1"…, or "All" when the sheet names no section */
  sections: string[];
  room: string;
  lab: boolean;
  /** "Tutorial" when the sheet marks it as one */
  note?: string;
};

export type TimetableCourse = {
  /** As written in FAST's sheet, e.g. "Data St" */
  abbr: string;
  /** Full name when known, e.g. "Data Structures" */
  name: string;
};

export type TimetableRoom = { name: string; place?: string };

export type Timetable = {
  campus: string;
  campusName: string;
  school: string;
  /** "Fall 2026" */
  semester: string;
  source: { name: string; url: string };
  /** When the sheet was last read */
  checkedAt: string;
  /** When the timetable last changed */
  changedAt: string;
  days: string[];
  groups: TimetableGroup[];
  courses: TimetableCourse[];
  rooms: TimetableRoom[];
  classes: TimetableClass[];
};

export const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
