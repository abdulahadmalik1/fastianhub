// Reads FAST Islamabad's public timetable sheet and saves it to
// data/timetable/islamabad.json. If the sheet doesn't look like a full teaching
// week (e.g. during dead week FAST replaces the day tabs), the saved copy is kept
// and the script exits with an error so the problem is noticed.
//
//   npx tsx --tsconfig tsconfig.json scripts/sync-timetable.ts
//   npx tsx --tsconfig tsconfig.json scripts/sync-timetable.ts --snapshot path/to/sheets-api.json

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { ISLAMABAD_SHEET_ID, looksComplete, parseIslamabad } from '../lib/timetable/islamabad';
import { fetchSpreadsheet, type Spreadsheet } from '../lib/timetable/sheet-html';
import type { Timetable } from '../lib/timetable/types';

const OUTPUT = 'data/timetable/islamabad.json';

async function main() {
  const args = process.argv.slice(2);
  const snapshotPath = args.includes('--snapshot') ? args[args.indexOf('--snapshot') + 1] : null;
  const sheetId = process.env.ISLAMABAD_SHEET_ID || ISLAMABAD_SHEET_ID;

  let sheet: Spreadsheet;
  if (snapshotPath) {
    // A copy saved from the Sheets API: { spreadsheetId, sheets: [{ title, grid }] }
    const saved = JSON.parse(readFileSync(snapshotPath, 'utf8'));
    sheet = { id: saved.spreadsheetId, title: saved.title ?? 'FSC Time-Table', tabs: saved.sheets.map((s: { title: string; grid: Spreadsheet['tabs'][number]['grid'] }) => ({ title: s.title, grid: s.grid.map(row => row.map(cell => ({ text: (cell.text ?? '').trim(), bg: cell.bg ?? null, fg: cell.fg ?? null, bold: Boolean(cell.bold) }))) })) };
  } else {
    sheet = await fetchSpreadsheet(sheetId);
  }

  const previous: Timetable | undefined = existsSync(OUTPUT) ? JSON.parse(readFileSync(OUTPUT, 'utf8')) : undefined;
  const timetable = parseIslamabad(sheet, previous);
  const problems = looksComplete(timetable);
  console.log(`${sheet.title}: ${timetable.semester}, ${timetable.days.length} days, ${timetable.groups.length} groups, ${timetable.courses.length} courses, ${timetable.rooms.length} rooms, ${timetable.classes.length} classes`);

  if (problems.length) {
    console.error(`Not saved, the sheet doesn't look like a full week: ${problems.join('; ')}.`);
    if (previous) {
      writeFileSync(OUTPUT, JSON.stringify({ ...previous, checkedAt: new Date().toISOString() }) + '\n');
      console.error(`Kept the saved ${previous.semester} timetable (last changed ${previous.changedAt}).`);
    }
    process.exitCode = 1;
    return;
  }

  mkdirSync(dirname(OUTPUT), { recursive: true });
  writeFileSync(OUTPUT, JSON.stringify(timetable) + '\n');
  console.log(timetable.changedAt === previous?.changedAt ? 'No changes.' : `Saved ${OUTPUT}.`);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
