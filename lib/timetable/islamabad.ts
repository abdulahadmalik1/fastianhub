// FAST Islamabad, School of Computing. Reads the day tabs of FAST's public
// timetable sheet. Each class is a coloured cell: the colour says which batch and
// programme it is for (the legend is in the top rows), the column says the time
// slot and the row says the room.

import { fullCourseName } from './course-names';
import type { Cell, SheetTab, Spreadsheet } from './sheet-html';
import { DAY_NAMES, type Timetable, type TimetableClass, type TimetableGroup, type TimetableRoom } from './types';

export const ISLAMABAD_SHEET_ID = '1vlTuotLw34fedME3gNQj09cZw-todVomxAiu5P1wZ6Q';

type Slot = { startCol: number; endCol: number; start: number; end: number };

/** "08:30-09:50" → minutes. Times before 8 are afternoon (the sheet uses a 12-hour clock). */
function parseTimeRange(text: string) {
  const match = text.match(/(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/);
  if (!match) return null;
  const [rawStartH, startM, rawEndH, endM] = match.slice(1).map(Number);
  let startH = rawStartH, endH = rawEndH;
  if (startH < 8) startH += 12;
  if (endH < 8) endH += 12;
  if (endH < startH) endH += 12;
  return { start: startH * 60 + startM, end: endH * 60 + endM };
}

function slotsFromHeader(row: Cell[]) {
  const slots: Slot[] = [];
  let current: Slot | null = null;
  row.forEach((cell, col) => {
    const text = cell.text.trim();
    const time = parseTimeRange(text);
    if (time) {
      if (current) slots.push({ ...current, endCol: col - 1 });
      current = { startCol: col, endCol: col, ...time };
    } else if (current && /room/i.test(text)) {
      slots.push({ ...current, endCol: col - 1 });
      current = null;
    }
  });
  if (current) slots.push({ ...(current as Slot), endCol: row.length - 1 });
  return slots;
}

function groupFromLegend(text: string): Omit<TimetableGroup, 'color'> {
  const year = text.match(/\((20\d{2})\)/);
  if (year) return { batch: year[1], program: text.replace(year[0], '').trim() };
  if (/^ms\b/i.test(text)) return { batch: 'MS', program: text };
  if (/^phd\b/i.test(text)) return { batch: 'PhD', program: text };
  if (/repeat/i.test(text)) return { batch: 'Repeat', program: 'Repeat courses' };
  return { batch: 'Other', program: text };
}

/** "(CS-A)", "(SE/A/B)", "(CS-A&B)", "(CS-A, 25)", "(B)" → section names. */
function expandSections(raw: string, program: string) {
  const s = raw.trim();
  const slash = s.match(/^([A-Za-z0-9]+)\/([A-Za-z0-9](?:\/[A-Za-z0-9])*)/);
  if (slash) return slash[2].split('/').map(letter => `${slash[1]}-${letter}`.toUpperCase());
  const amp = s.match(/^([A-Za-z0-9]+)-([A-Za-z0-9])&([A-Za-z0-9])/);
  if (amp) return [`${amp[1]}-${amp[2]}`, `${amp[1]}-${amp[3]}`].map(x => x.toUpperCase());
  const comma = s.match(/^([A-Za-z0-9-]+)(?:,\s*\d+)?/);
  if (comma && comma[1].includes('-')) return [comma[1].toUpperCase()];
  if (/^[A-Z]$/i.test(s)) return [`${program.replace(/^(BS|MS)\s+/i, '').trim()}-${s}`.toUpperCase()];
  return [s.toUpperCase()];
}

const skip = /reserv|reseved|p\s*r\s*a\s*y\s*e\s*r|extended till|inc\. ?10 ?min|\b(fsm|ee)\b|^tutorial/i;
const roomName = /^[A-Z]{1,2}-\d{3}[A-Z]?$|lab|auditorium/i;

function placeOf(room: string) {
  const match = room.match(/^([A-D])-(\d)\d{2}/);
  if (!match) return undefined;
  const floor = Number(match[2]);
  const ordinal = floor === 1 ? '1st' : floor === 2 ? '2nd' : floor === 3 ? '3rd' : `${floor}th`;
  return `${ordinal} floor, Block ${match[1]}`;
}

export function parseIslamabad(sheet: Spreadsheet, previous?: Timetable): Timetable {
  // A plain "Monday" tab wins; otherwise FAST's special weeks ("Monday (Dead Week)") count as that day.
  const dayName = (title: string) => title.trim().toLowerCase().replace(/\s*\(.*\)\s*$/, '');
  const dayTabs = DAY_NAMES.map(day => sheet.tabs.find(tab => tab.title.trim().toLowerCase() === day.toLowerCase())
    ?? sheet.tabs.find(tab => dayName(tab.title) === day.toLowerCase()));
  const welcome = sheet.tabs.find(tab => /welcome/i.test(tab.title));
  const heading = welcome?.grid[0]?.map(cell => cell.text).find(Boolean) ?? sheet.title;
  const term = (heading.match(/(Fall|Spring|Summer)[\s-]*(20\d{2})/i) ?? sheet.title.match(/(Fall|Spring|Summer)[\s-]*(20\d{2})/i));
  const semester = term ? `${term[1][0].toUpperCase()}${term[1].slice(1).toLowerCase()} ${term[2]}` : sheet.title;

  // Legend: the coloured headings in the first rows of every day tab.
  const groups: TimetableGroup[] = [];
  const legend = new Map<string, number>(); // "colour|day" or "colour|evening" → group
  const addLegend = (tab: SheetTab, eveningFrom: number) => {
    for (let r = 0; r < 4; r++) (tab.grid[r] ?? []).forEach((cell, col) => {
      const text = cell.text.trim();
      const bg = cell.bg?.toLowerCase();
      if (!text || !bg || bg === '#ffffff' || DAY_NAMES.some(day => text.toLowerCase().includes(day.toLowerCase()))) return;
      const info = groupFromLegend(text);
      let index = groups.findIndex(g => g.batch === info.batch && g.program === info.program);
      if (index === -1) index = groups.push({ ...info, color: bg }) - 1;
      legend.set(`${bg}|${col >= eveningFrom ? 'evening' : 'day'}`, index);
      if (!legend.has(bg)) legend.set(bg, index);
    });
  };

  const courses: Timetable['courses'] = [];
  const courseIndex = new Map<string, number>();
  const rooms = new Map<string, TimetableRoom>();
  const classes: TimetableClass[] = [];
  const seen = new Set<string>();

  dayTabs.forEach((tab, day) => {
    if (!tab) return;
    const grid = tab.grid;
    let headerRow = grid.findIndex((row, r) => r < 10 && row.some(cell => parseTimeRange(cell.text)));
    if (headerRow === -1) headerRow = 4;
    const header = grid[headerRow] ?? [];
    const labRow = grid.findIndex((row, r) => r > headerRow && row[0]?.text.trim().toLowerCase() === 'lab');
    const classSlots = slotsFromHeader(header);
    const labSlots = labRow === -1 ? [] : slotsFromHeader(grid[labRow]);
    let rightRoomCol = header.findIndex((cell, col) => col > 15 && /room/i.test(cell.text));
    if (rightRoomCol === -1) rightRoomCol = 30;
    addLegend(tab, rightRoomCol);

    grid.forEach((row, r) => {
      if (r <= headerRow || r === labRow) return;
      const isLabRow = labRow !== -1 && r > labRow;
      const slots = isLabRow ? labSlots : classSlots;
      const leftRoom = row[0]?.text.trim() ?? '';
      const rightRoom = row[rightRoomCol]?.text.trim() ?? '';
      for (const name of [leftRoom, rightRoom]) if (name && roomName.test(name)) rooms.set(name, { name, place: placeOf(name) });

      row.forEach((cell, col) => {
        const raw = cell.text.replace(/\s+/g, ' ').trim();
        // "ReSch" cells are one-off reschedules, not part of the weekly timetable.
        if (col === 0 || col === rightRoomCol || !raw || skip.test(raw) || /\bre-?sch/i.test(raw)) return;
        const bg = cell.bg?.toLowerCase() ?? '';
        const evening = col >= rightRoomCol;
        const group = legend.get(`${bg}|${evening ? 'evening' : 'day'}`) ?? legend.get(bg);
        const slot = slots.find(s => col >= s.startCol && col <= s.endCol);
        if (group === undefined || !slot) return;

        const time = parseTimeRange(raw) ?? slot;
        const text = raw.replace(/\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}/, '').trim();
        const parts = text.match(/^(.+?)\s*\(([^)]+)\)/);
        // Drop notes FAST adds to a cell: "ReSch", "Dec 04", a room code, an unclosed "(…".
        const note = /\btutorial\b/i.test(text) ? 'Tutorial' : undefined;
        const abbr = (parts ? parts[1] : text)
          .replace(/\btutorial\b/i, '')
          .replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2}\b.*$/i, '')
          .replace(/\s+[A-D]-\d{3}\s*$/, '')
          .replace(/\s*\(.*$/, '')
          .trim();
        const sections = parts ? expandSections(parts[2], groups[group].program) : ['All'];
        const room = (evening && rightRoom) ? rightRoom : (leftRoom || rightRoom);
        if (!abbr || !room) return;

        let course = courseIndex.get(abbr.toLowerCase());
        if (course === undefined) {
          course = courses.push({ abbr, name: fullCourseName(abbr) }) - 1;
          courseIndex.set(abbr.toLowerCase(), course);
        }
        const id = `${day}|${time.start}|${room}|${course}|${sections.join(',')}`;
        if (seen.has(id)) return;
        seen.add(id);
        classes.push({ day, start: time.start, end: time.end, course, group, sections, room, lab: isLabRow || /\blab\b/i.test(abbr), ...(note ? { note } : {}) });
      });
    });
  });

  classes.sort((a, b) => a.day - b.day || a.start - b.start || a.room.localeCompare(b.room));
  const now = new Date().toISOString();
  const result: Timetable = {
    campus: 'islamabad',
    campusName: 'Islamabad',
    school: 'FAST School of Computing',
    semester,
    source: { name: sheet.title, url: `https://docs.google.com/spreadsheets/d/${sheet.id}/htmlview` },
    checkedAt: now,
    changedAt: now,
    // Every weekday is listed; a day without a tab simply has no classes.
    days: [...DAY_NAMES],
    groups,
    courses,
    rooms: [...rooms.values()].sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true })),
    classes,
  };
  // Keep the old "changed" time when nothing but the check time is different.
  if (previous && JSON.stringify({ ...previous, checkedAt: '', changedAt: '' }) === JSON.stringify({ ...result, checkedAt: '', changedAt: '' })) {
    result.changedAt = previous.changedAt;
  }
  return result;
}

/** The copy built into the site is only replaced by a full, regular teaching week. */
export function looksComplete(timetable: Timetable) {
  const problems: string[] = [];
  const quiet = DAY_NAMES.slice(0, 5).filter((_, day) => timetable.classes.filter(c => c.day === day).length < 30);
  if (quiet.length) problems.push(`not a regular week, few or no classes on ${quiet.join(', ')}`);
  if (timetable.classes.length < 300) problems.push(`only ${timetable.classes.length} classes`);
  if (!timetable.groups.some(g => /^20\d{2}$/.test(g.batch))) problems.push('no BS batches in the legend');
  return problems;
}
