'use client';

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import Icon from '@/components/Icon';
import styles from '@/components/GpaCalculator.module.css';
import { cumulative, formatGpa, gradePoints, grades, requiredGpa, semesterTotals, type Grade } from '@/lib/gpa';
import { electiveCourses, studyPlanCourses, studyPlans } from '@/lib/gpa-study-plans';

type Row = { id: string; name: string; code?: string; credits: number; grade: Grade | ''; repeat?: boolean; oldGrade?: Grade | '' };
type Tab = 'sgpa' | 'cgpa';
type Saved = { rows: Row[]; previousCgpa: string; previousCredits: string };
type Suggestion = { name: string; code?: string; credits: number; elective?: boolean };

const STORAGE_KEY = 'fastianhub_gpa_v1';
const MAX_CREDITS = 6;
const romans = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
const minor = new Set(['and', 'of', 'to', 'for', 'the', 'in', 'its', '&']);

const normalize = (text: string) => text.toLowerCase().replace(/[^a-z0-9+ ]+/g, ' ').replace(/\s+/g, ' ').trim();
const acronym = (name: string) => name.toLowerCase().replace(/[^a-z ]+/g, ' ').split(' ').filter(word => word && !minor.has(word)).map(word => word[0]).join('');
const baseName = (name: string) => name.replace(/\s+Lab$/i, '');
let counter = 0;
const newId = () => `${Date.now().toString(36)}-${(counter++).toString(36)}`;
const parse = (value: string) => { const number = Number.parseFloat(value); return Number.isFinite(number) ? number : null; };

// Lectures and labs are separate, individually selectable entries.
const searchIndex = (() => {
  const entries: Suggestion[] = [...studyPlanCourses];
  const known = new Set(studyPlanCourses.map(course => course.name.toLowerCase()));
  for (const name of electiveCourses) if (!known.has(name.toLowerCase())) entries.push({ name, credits: 3, elective: true });
  return entries.map(entry => ({ ...entry, short: acronym(entry.name), haystack: normalize(`${entry.name} ${acronym(baseName(entry.name))} ${entry.code ?? ''} ${entry.code?.replace(/(\D+)(\d+)/, '$1 $2') ?? ''}`) }));
})();

function search(query: string) {
  const q = normalize(query);
  if (!q) return [];
  const words = q.split(' ');
  const compact = q.replace(/ /g, '');
  const scored: { entry: Suggestion; score: number }[] = [];
  for (const entry of searchIndex) {
    let score = 0;
    if (entry.code && entry.code.toLowerCase() === compact) score = 100;
    else if (entry.short === compact) score = 90;
    else if (entry.short.startsWith(compact) && compact.length >= 2) score = 60;
    if (words.every(word => entry.haystack.includes(word))) score = Math.max(score, entry.haystack.startsWith(q) ? 80 : 50);
    if (!score) continue;
    if (/ lab$/i.test(entry.name) && !/lab/.test(q)) score -= 15;
    if (entry.elective) score -= 5;
    scored.push({ entry, score });
  }
  return scored.sort((a, b) => b.score - a.score || a.entry.name.length - b.entry.name.length).slice(0, 8).map(item => item.entry);
}

function loadSaved(): Saved | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (!value || typeof value !== 'object') return null;
    const saved = value as Partial<Saved>;
    const rows = Array.isArray(saved.rows) ? saved.rows.filter(row => row && typeof row.name === 'string' && typeof row.credits === 'number').map(row => ({
      id: newId(), name: row.name, ...(typeof row.code === 'string' ? { code: row.code } : {}), credits: Math.max(0, Math.min(MAX_CREDITS, row.credits)),
      grade: (grades as string[]).includes(row.grade) ? row.grade : '', repeat: !!row.repeat, oldGrade: (grades as string[]).includes(row.oldGrade ?? '') ? row.oldGrade : '',
    }) as Row) : [];
    return { rows, previousCgpa: typeof saved.previousCgpa === 'string' ? saved.previousCgpa : '', previousCredits: typeof saved.previousCredits === 'string' ? saved.previousCredits : '' };
  } catch { return null; }
}

const blankCourse = { name: '', credits: 3, grade: '' } as const;
const starterRows: Row[] = ['first', 'second', 'third'].map(id => ({ ...blankCourse, id }));
const hasCourse = (row: Row) => Boolean(row.name.trim() || row.grade || row.repeat || row.credits !== blankCourse.credits);

function CourseSearch({ row, index, onChange, onPick }: {
  row: Row; index: number; onChange: (name: string) => void; onPick: (entry: Suggestion) => void;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();
  const query = row.name.trim();
  const suggestions = useMemo(() => open && query ? search(query) : [], [open, query]);
  const expanded = suggestions.length > 0;

  function choose(entry: Suggestion) {
    onPick(entry);
    setOpen(false);
  }

  function onSearchKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') { event.preventDefault(); setOpen(false); }
    else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const count = suggestions.length;
      setActive(count ? (active + (event.key === 'ArrowDown' ? 1 : -1) + count) % count : 0);
      setOpen(true);
    } else if (event.key === 'Enter' && expanded) {
      event.preventDefault();
      if (suggestions[active]) choose(suggestions[active]);
      else setOpen(false);
    }
  }

  return <div className={styles.searchArea} onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }}>
    <div className="search-wrap">
      <Icon name="search" size={17} />
      <input className="search-input" type="text" value={row.name}
        onChange={event => { onChange(event.target.value); setOpen(true); setActive(0); }} onKeyDown={onSearchKey}
        placeholder="Name" aria-label={`Course ${index + 1} name`} role="combobox"
        aria-expanded={expanded} aria-controls={expanded ? listId : undefined} aria-autocomplete="list"
        aria-activedescendant={expanded ? `${listId}-${active}` : undefined} autoComplete="off" enterKeyHint="done" />
    </div>
    {expanded && <ul className={styles.suggestions} id={listId} role="listbox" aria-label="Matching courses"
      onMouseDown={event => event.preventDefault()}>
      {suggestions.map((entry, i) => <li key={`${entry.name}|${entry.credits}`} id={`${listId}-${i}`} role="option" aria-selected={i === active} className={i === active ? styles.suggestionActive : styles.suggestion}>
        <button type="button" className={styles.suggestionMain} onClick={() => choose(entry)} onMouseEnter={() => setActive(i)}>
          <span>{entry.name}</span>
          {suggestions.some(other => other.name === entry.name && other.credits !== entry.credits) &&
            <small>{entry.credits} {entry.credits === 1 ? 'credit' : 'credits'}</small>}
        </button>
      </li>)}
    </ul>}
  </div>;
}

function Score({ label, value }: { label: string; value: number }) {
  return <output className={styles.result} aria-atomic="true">
    <span>{label} <strong>{formatGpa(value)}</strong></span>
  </output>;
}

export default function GpaCalculator() {
  const [tab, setTab] = useState<Tab>('sgpa');
  const [rows, setRows] = useState<Row[]>([]);
  const [previousCgpa, setPreviousCgpa] = useState('');
  const [previousCredits, setPreviousCredits] = useState('');
  const [targetCgpa, setTargetCgpa] = useState('');
  const [nextCredits, setNextCredits] = useState('17');
  const planRef = useRef<HTMLDetailsElement>(null);
  const [plan, setPlan] = useState(0);
  const [semester, setSemester] = useState(0);
  const [notice, setNotice] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [initialRows, setInitialRows] = useState(starterRows);
  const [mobilePreview, setMobilePreview] = useState(false);

  useEffect(() => {
    const saved = loadSaved();
    const short = window.matchMedia('(max-height: 599px)');
    const phone = window.matchMedia('(max-width: 639px)');
    const updateDefaults = () => setInitialRows(starterRows.slice(0, phone.matches ? 1 : short.matches ? 2 : 3));
    const updatePreview = () => {
      updateDefaults();
      setMobilePreview(phone.matches);
      if (phone.matches) setRows(rows => rows.filter(hasCourse));
    };
    short.addEventListener('change', updateDefaults);
    phone.addEventListener('change', updatePreview);
    queueMicrotask(() => {
      if (saved) {
        // A previous session may have saved just one untouched input.
        if (saved.rows.some(hasCourse)) setRows(saved.rows);
        setPreviousCgpa(saved.previousCgpa);
        setPreviousCredits(saved.previousCredits);
      }
      updatePreview();
      setLoaded(true);
    });
    return () => {
      short.removeEventListener('change', updateDefaults);
      phone.removeEventListener('change', updatePreview);
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ rows: rows.map(({ name, code, credits, grade, repeat, oldGrade }) => ({ name, code, credits, grade, repeat, oldGrade })), previousCgpa, previousCredits })); } catch { /* Works without saving. */ }
  }, [loaded, rows, previousCgpa, previousCredits]);

  const visibleRows = rows.length ? rows : initialRows;
  const courses = rows.filter(hasCourse);
  const canRemove = visibleRows.length > 1 || courses.length > 0;
  const canClear = rows.length > initialRows.length || (rows.length > 1 && courses.length > 0);
  const totals = useMemo(() => semesterTotals(rows), [rows]);
  const sgpa = totals.gpa;
  const onlyExcludedGrades = sgpa === null && rows.some(row => row.grade);

  const announce = (message: string) => { setNotice(message); window.setTimeout(() => setNotice(current => current === message ? '' : current), 2600); };
  const update = (id: string, change: Partial<Row>) => setRows(visibleRows.map(row => row.id === id ? { ...row, ...change } : row));
  const remove = (id: string) => setRows(visibleRows.filter(row => row.id !== id));

  // A course from the list has fixed credit hours; only a course typed by hand can change them.
  const fixedCredits = (row: Row) => searchIndex.some(entry => entry.name.toLowerCase() === row.name.trim().toLowerCase() && entry.credits === row.credits);
  function rename(id: string, name: string) {
    const matches = searchIndex.filter(entry => entry.name.toLowerCase() === name.trim().toLowerCase());
    update(id, { name, code: matches.length === 1 ? matches[0].code : undefined, ...(matches.length === 1 ? { credits: matches[0].credits } : {}) });
  }

  function pick(id: string, entry: Suggestion) {
    if (rows.some(row => row.id !== id && row.name.toLowerCase() === entry.name.toLowerCase() && row.credits === entry.credits)) {
      announce('Already in your list.');
      return;
    }
    update(id, { name: entry.name, code: entry.code, credits: entry.credits });
  }

  function loadSemester() {
    setMobilePreview(false);
    const existing = rows.filter(row => row.name.trim() || row.grade);
    const courses = studyPlans[plan].semesters[semester].map(index => studyPlanCourses[index]);
    const fresh = courses.filter(course => !existing.some(row =>
      row.name.toLowerCase() === course.name.toLowerCase() && row.credits === course.credits));
    setRows([...existing, ...fresh.map(course => ({ ...course, id: newId(), grade: '' as const }))]);
    if (!fresh.length) announce('Already in your list.');
    else setNotice('');
    if (planRef.current) planRef.current.open = false;
  }

  function addBlank(button: HTMLButtonElement) {
    setMobilePreview(false);
    if (planRef.current) planRef.current.open = false;
    setRows([...visibleRows, { ...blankCourse, id: newId() }]);
    if (window.matchMedia('(max-width: 639px)').matches) {
      requestAnimationFrame(() => button.scrollIntoView({ block: 'nearest' }));
    }
  }

  // CGPA: previous record, minus repeated courses' old attempts, plus this term.
  const prevCgpa = parse(previousCgpa);
  const prevCredits = parse(previousCredits);
  const removed = useMemo(() => {
    let credits = 0, points = 0;
    for (const row of rows) {
      const old = row.repeat && row.oldGrade ? gradePoints[row.oldGrade] : null;
      if (old === null || !row.grade || gradePoints[row.grade] === null) continue;
      credits += row.credits; points += old * row.credits;
    }
    return { credits, points };
  }, [rows]);
  const prevValid = prevCgpa !== null && prevCgpa >= 0 && prevCgpa <= 4 && prevCredits !== null && prevCredits >= 0;
  const result = prevValid ? cumulative(prevCgpa, prevCredits, totals, removed) : (totals.credits ? { credits: totals.credits, cgpa: totals.gpa ?? 0 } : null);
  const target = parse(targetCgpa);
  const next = parse(nextCredits);
  const baseCgpa = result?.cgpa ?? (prevValid ? prevCgpa : null);
  const baseCredits = result?.credits ?? (prevValid ? prevCredits : null);
  const needed = target !== null && baseCgpa !== null && baseCredits !== null && next ? requiredGpa(baseCgpa, baseCredits, target, next) : null;

  function renderCourse(row: Row, index: number) {
    const name = row.name || `Course ${index + 1}`;
    return <li key={row.id} className={styles.row}>
      <div className={styles.rowName}>
        <span className={styles.caption}>Course <span className={styles.nameLabel}>name</span><span className={styles.courseNumber}>{index + 1}</span></span>
        <CourseSearch row={row} index={index} onChange={name => rename(row.id, name)}
          onPick={entry => pick(row.id, entry)} />
      </div>
      <div className={styles.hours}>
        <span className={styles.caption}>Credit hours</span>
        {fixedCredits(row)
          ? <div className={`${styles.credits} ${styles.creditsFixed}`} aria-label={`${row.credits} credit hours for ${name}`}><span>{row.credits}</span></div>
          : <div className={styles.credits} role="group" aria-label={`Credit hours for ${name}`}>
            <button type="button" onClick={() => update(row.id, { credits: Math.max(0, row.credits - 1) })} aria-label="One credit hour less">−</button>
            <span>{row.credits}</span>
            <button type="button" onClick={() => update(row.id, { credits: Math.min(MAX_CREDITS, row.credits + 1) })} aria-label="One credit hour more">+</button>
          </div>}
      </div>
      <div className={styles.gradeField}>
        <span className={styles.caption}>Grade</span>
        <label className={`${styles.grade} ${row.grade ? styles.gradeSet : ''}`}>
          <select aria-label={`Grade for ${name}`} value={row.grade} onChange={event => update(row.id, { grade: event.target.value as Grade | '' })}>
            <option value="">Select grade</option>
            {grades.map(grade => <option key={grade} value={grade}>{grade}</option>)}
          </select>
        </label>
      </div>
      {canRemove && <button type="button" className={styles.remove} onClick={() => remove(row.id)} aria-label={`Remove ${name}`}><Icon name="close" size={16} /></button>}
    </li>;
  }

  const extraCount = mobilePreview ? Math.max(0, visibleRows.length - 2) : 0;

  return <section className={styles.calculator} aria-label="FAST GPA calculator">
    <div className={styles.tabs} role="tablist" aria-label="Calculator">
      {([['sgpa', 'Semester GPA'], ['cgpa', 'CGPA']] as const).map(([id, label]) =>
        <button key={id} type="button" role="tab" id={`gpa-tab-${id}`} aria-controls={`gpa-panel-${id}`} aria-selected={tab === id} className={tab === id ? styles.tabActive : styles.tab} onClick={() => setTab(id)}>{label}</button>)}
    </div>

    {tab === 'sgpa' && <div role="tabpanel" id="gpa-panel-sgpa" aria-labelledby="gpa-tab-sgpa" className={styles.panel}>
      <ul className={styles.rows} aria-label="Your courses" data-initial={!loaded || undefined}>
        {(extraCount ? visibleRows.slice(0, 2) : visibleRows).map(renderCourse)}
      </ul>
      {extraCount > 0 && <details className={styles.moreCourses}>
        <summary>
          <span>Show {extraCount} more {extraCount === 1 ? 'course' : 'courses'}</span>
          <span>Show less</span>
          <Icon name="chevron" size={16} />
        </summary>
        <ul className={styles.rows} aria-label="Additional courses">
          {visibleRows.slice(2).map((row, index) => renderCourse(row, index + 2))}
        </ul>
      </details>}

      <div className={styles.quickActions}>
        <button type="button" className={styles.addCourse} onClick={event => addBlank(event.currentTarget)}>
          <span aria-hidden="true">+</span> Add course
        </button>
        <details ref={planRef}>
          <summary><span>Autofill courses</span><span>Cancel</span></summary>
          <div className={styles.planPicker}>
            <label className={styles.field}>
              <span>Program</span>
              <span className={styles.grade}>
                <select value={plan} onChange={event => setPlan(Number(event.target.value))}>
                  {studyPlans.map((option, index) => <option key={option.name} value={index}>{option.name}</option>)}
                </select>
              </span>
            </label>
            <label className={styles.field}>
              <span>Semester</span>
              <span className={styles.grade}>
                <select value={semester} onChange={event => setSemester(Number(event.target.value))}>
                  {romans.map((roman, index) => <option key={roman} value={index}>Semester {index + 1}</option>)}
                </select>
              </span>
            </label>
            <button type="button" className="primary-button" onClick={loadSemester}>Add to list</button>
          </div>
        </details>
      </div>

      {notice && <p role="status" className={styles.hint}>{notice}</p>}
      {(!onlyExcludedGrades || canClear) && <div className={styles.listFooter}>
        {!onlyExcludedGrades && <Score label="SGPA" value={sgpa ?? 0} />}
        {canClear && <button type="button" className="text-button" onClick={() => { setRows([]); setNotice(''); }}>Clear all</button>}
      </div>}
      {onlyExcludedGrades && <p className={styles.prompt} aria-live="polite">Only graded credits count. W and I are excluded.</p>}
    </div>}

    {tab === 'cgpa' && <div role="tabpanel" id="gpa-panel-cgpa" aria-labelledby="gpa-tab-cgpa" className={styles.panel}>
      <h3 className={styles.panelTitle}>Before this semester</h3>
      <div className={styles.fields}>
        <label className={styles.field}><span>Previous CGPA</span>
          <input inputMode="decimal" value={previousCgpa} onChange={event => setPreviousCgpa(event.target.value)} placeholder="e.g. 3.12" />
        </label>
        <label className={styles.field}><span>Completed credits</span>
          <input inputMode="numeric" value={previousCredits} onChange={event => setPreviousCredits(event.target.value)} placeholder="e.g. 52" />
        </label>
      </div>
      <p className={styles.hint}>First semester? Leave both fields blank.</p>
      {previousCgpa && prevCgpa !== null && (prevCgpa < 0 || prevCgpa > 4) && <p className={styles.warning}>CGPA must be between 0 and 4.</p>}

      <h3 className={styles.panelTitle}>This semester</h3>
      {courses.length === 0 ? <p className={styles.hint}><button type="button" className="text-button" onClick={() => setTab('sgpa')}>Add this semester&apos;s courses</button></p>
        : <>
          <p className={styles.thisTerm}><strong>{sgpa === null ? '-' : formatGpa(sgpa)}</strong> SGPA <button type="button" className="text-button" onClick={() => setTab('sgpa')}>Edit courses</button></p>
          <details className={styles.repeats}>
            <summary>Repeating a course?<Icon name="chevron" size={16} /></summary>
            <ul>{courses.map((row, index) => <li key={row.id}>
              <label className={styles.check}><input type="checkbox" checked={!!row.repeat} onChange={event => update(row.id, { repeat: event.target.checked })} /> {row.name || `Course ${index + 1}`}</label>
              {row.repeat && <label className={`${styles.grade} ${styles.gradeSet}`}>
                <select aria-label={`Old grade for ${row.name}`} value={row.oldGrade ?? ''} onChange={event => update(row.id, { oldGrade: event.target.value as Grade | '' })}>
                  <option value="">Old grade</option>
                  {grades.filter(grade => gradePoints[grade] !== null).map(grade => <option key={grade} value={grade}>{grade}</option>)}
                </select></label>}
            </li>)}</ul>
            <p className={styles.hint}>The old attempt&apos;s grade and credit hours are taken out of your previous CGPA, even if the new grade is lower.</p>
          </details>
        </>}

      {result ? <Score label={prevValid && courses.length ? 'New CGPA' : 'CGPA'} value={result.cgpa} />
        : <p className={styles.prompt} aria-live="polite">Enter your previous record or add graded courses.</p>}

      <details className={styles.planner}>
        <summary>Plan next semester <Icon name="chevron" size={16} /></summary>
        <div className={styles.fields}>
          <label className={styles.field}><span>Target CGPA</span>
            <input inputMode="decimal" value={targetCgpa} onChange={event => setTargetCgpa(event.target.value)} placeholder="e.g. 3.00" />
          </label>
          <label className={styles.field}><span>Next term credits</span>
            <input inputMode="numeric" value={nextCredits} onChange={event => setNextCredits(event.target.value)} />
          </label>
        </div>
        {targetCgpa && <p className={styles.plan} aria-live="polite">{needed === null ? 'Enter your CGPA above first.'
          : needed > 4 ? <>Not reachable in one semester: you would need <strong>{formatGpa(needed)}</strong>. Spread it over two semesters or repeat a low-grade course.</>
            : needed <= 0 ? <>You are already there. Any passing semester keeps you at or above {formatGpa(target!)}.</>
              : <>You need an SGPA of <strong>{formatGpa(needed)}</strong> next semester.</>}</p>}
      </details>
    </div>}
  </section>;
}
