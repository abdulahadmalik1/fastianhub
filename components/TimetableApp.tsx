'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import FilterSelect from '@/components/FilterSelect';
import Icon from '@/components/Icon';
import styles from '@/components/TimetableApp.module.css';
import { batchLabel as labelFor, labGroups, pickableGroups, sectionsOf as sectionsFor, labGroupLabel } from '@/lib/timetable/helpers';
import { syncStatus } from '@/lib/timetable/sync-status';
import type { Timetable, TimetableClass } from '@/lib/timetable/types';

type Props = {
  data: Timetable;
  /** Past-papers page for each course, by course index */
  courseLinks: (string | null)[];
};

type Choice = { group: string; section: string; lab: string; added: string[]; hidden: string[] };
type Tab = 'mine' | 'rooms';

const DAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const SHOW_COURSE_EDITOR = false;
const emptyChoice: Choice = { group: '', section: '', lab: '', added: [], hidden: [] };

const pad = (n: number) => String(n).padStart(2, '0');
function clock(minutes: number) {
  const h = Math.floor(minutes / 60), m = minutes % 60;
  return `${h % 12 === 0 ? 12 : h % 12}:${pad(m)}`;
}
const roomLabel = (room: string) => room.replace(/[()]/g, '');
const roomClock = (minutes: number) => `${clock(minutes)} ${minutes < 720 ? 'AM' : 'PM'}`;
function timeRange(start: number, end: number) {
  const crossesNoon = start < 720 && end >= 720;
  return `${crossesNoon ? roomClock(start) : clock(start)} – ${roomClock(end)}`;
}
// Same text as timeRange, split so phones can stack the start over the end.
function timeParts(start: number, end: number) {
  // AM/PM sits in its own span so phones can drop it and show a bigger time.
  const part = (text: string) => {
    const [, clockText, meridiem] = /^(.*?)( [AP]M)?$/.exec(text)!;
    // Phones show 08:30 style times; the extra 0 is hidden on desktop.
    const lead = /^\d:/.test(clockText) && <span className={styles.lead}>0</span>;
    return <span>{lead}{clockText}{meridiem && <span className={styles.meridiem}>{meridiem}</span>}</span>;
  };
  const [from, to] = timeRange(start, end).split(' – ');
  return <>{part(from)}<span className={styles.timeDash}> – </span>{part(to)}</>;
}
// "Margala 4 C-212": phones add a comma after the building; desktop text is unchanged.
function roomParts(room: string) {
  const m = /^(.*\d) (\S+)$/.exec(room);
  return m ? <>{m[1]}<span className={styles.roomComma}>,</span> {m[2]}</> : room;
}
const overlaps = (a: TimetableClass, b: TimetableClass) => a.day === b.day && a.start < b.end && b.start < a.end;

const symbols = {
  edit: <path d="m15 5 4 4M4 20l4.5-1 12-12a2.8 2.8 0 0 0-4-4l-12 12L4 20Z" />,
  mine: <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M7 3v4m10-4v4M3 10h18M7 14h3m4 0h3M7 17h3" /></>,
  rooms: <path d="M3 21h18M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16m-4-9h.2" />,
  adjust: <><path d="M3 7h4m4 0h10M3 17h10m4 0h4" /><circle cx="9" cy="7" r="2" /><circle cx="15" cy="17" r="2" /></>,
};

function TimetableIcon({ name, size = 18 }: { name: keyof typeof symbols; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{symbols[name]}</svg>;
}

type Live = { timetable: Timetable; courseLinks: (string | null)[] };
const sameClasses = (a: Timetable, b: Timetable) => a.semester === b.semester && JSON.stringify(a.classes) === JSON.stringify(b.classes)
  && JSON.stringify(a.courses) === JSON.stringify(b.courses) && JSON.stringify(a.groups) === JSON.stringify(b.groups);

export default function TimetableApp({ data: initialData, courseLinks: initialLinks }: Props) {
  // The page opens with the timetable saved in the site, then swaps in the newest
  // one: first the copy kept on this device, then the server's (read from FAST's
  // sheet at most once a minute).
  const [live, setLive] = useState<Live>({ timetable: initialData, courseLinks: initialLinks });
  const { timetable: data, courseLinks } = live;
  const lastChecked = useRef(initialData.checkedAt);
  useEffect(() => {
    const cacheKey = `fastianhub-timetable-data-${initialData.campus}`;
    let cancelled = false;
    const take = (next: Live) => {
      if (next.timetable.checkedAt < lastChecked.current) return;
      lastChecked.current = next.timetable.checkedAt;
      // Only re-render the timetable when a class actually changed.
      setLive(current => sameClasses(current.timetable, next.timetable) ? current : next);
    };
    queueMicrotask(() => {
      try {
        const kept: Live | null = JSON.parse(localStorage.getItem(cacheKey) ?? 'null');
        if (!cancelled && kept?.timetable?.classes) take(kept);
      } catch { /* Nothing kept on this device yet. */ }
    });
    const fresh = (live: Live) => Date.now() - new Date(live.timetable.checkedAt).getTime() < 5 * 60_000;
    const load = () => fetch(`/api/timetable/${initialData.campus}`)
      .then(response => response.ok ? response.json() as Promise<Live> : Promise.reject(new Error(String(response.status))));
    // After a quiet spell the first answer is the older shared copy while the server
    // re-reads FAST's sheet in the background, so ask again (still "Syncing…") until it's in.
    const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
    const loadFresh = async () => {
      let next = await load();
      for (let attempt = 0; attempt < 4 && !fresh(next) && !cancelled; attempt++) {
        await wait(4000);
        next = await load();
      }
      return next;
    };
    const refresh = () => loadFresh()
      .then(next => {
        if (cancelled) return;
        take(next);
        try { localStorage.setItem(cacheKey, JSON.stringify(next)); } catch { /* Works without keeping a copy. */ }
        syncStatus.set({ status: fresh(next) ? 'synced' : 'failed', checkedAt: lastChecked.current });
      })
      .catch(() => { if (!cancelled) syncStatus.set({ status: 'failed', checkedAt: lastChecked.current }); });
    refresh();
    // Check again when the student comes back to the page, and every 3 minutes while it's on screen.
    const onVisible = () => { if (document.visibilityState === 'visible') refresh(); };
    document.addEventListener('visibilitychange', onVisible);
    const timer = setInterval(onVisible, 180_000);
    return () => { cancelled = true; document.removeEventListener('visibilitychange', onVisible); clearInterval(timer); };
  }, [initialData]);

  const storageKey = `fastianhub-timetable-${data.campus}`;
  const groupKey = (index: number) => `${data.groups[index].batch}|${data.groups[index].program}`;
  const offeringKey = (c: TimetableClass) => `${data.courses[c.course].abbr}|${groupKey(c.group)}|${c.sections.join(',')}`;

  const [tab, setTab] = useState<Tab>('mine');
  const [choice, setChoice] = useState<Choice>(emptyChoice);
  const [loaded, setLoaded] = useState(false);
  // The early script only matters in the page's first HTML. React may render it
  // there and adopt it on hydration, but must never create it on the client
  // (a later mount or navigation), so keep it only if it is already in the page.
  const [bootScript] = useState(() => typeof document === 'undefined' || document.getElementById('tt-boot') !== null);
  const [editing, setEditing] = useState(false);
  // False until the visitor has a timetable (a saved section, or Done pressed once).
  const [hasTimetable, setHasTimetable] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const [day, setDay] = useState<number | 'week'>(0);
  const [query, setQuery] = useState('');

  // Restore the saved timetable (or a shared link), and keep the clock ticking.
  useEffect(() => {
    queueMicrotask(() => {
      const params = new URLSearchParams(window.location.search);
      let restored: Choice | null = null;
      if (params.get('group')) {
        restored = { group: params.get('group') ?? '', section: params.get('section') ?? '', lab: params.get('lab') ?? '', added: params.getAll('add'), hidden: params.getAll('hide') };
      } else {
        try { restored = JSON.parse(localStorage.getItem(storageKey) ?? 'null'); } catch { restored = null; }
      }
      if (restored && typeof restored.group === 'string') setChoice({ ...emptyChoice, ...restored });
      if (restored?.section) setHasTimetable(true);
      const today = new Date();
      setNow(today);
      setDay(today.getDay() === 0 ? 0 : Math.min(today.getDay() - 1, 5));
      setLoaded(true);
    });
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, [storageKey]);

  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(storageKey, JSON.stringify(choice)); } catch { /* Works without saving. */ }
  }, [loaded, choice, storageKey]);

  // ---- Choosing a section -------------------------------------------------
  const groupOptions = useMemo(() => pickableGroups(data), [data]);
  const batchLabel = (batch: string) => labelFor(data.semester, batch);
  const batches = [...new Set(groupOptions.map(g => g.batch))];
  const chosenGroup = groupOptions.find(g => g.key === choice.group);
  const chosenBatch = choice.group.split('|')[0];
  const indexOf = (key: string) => groupOptions.find(g => g.key === key)?.index ?? -1;
  const sectionsOf = (key: string) => indexOf(key) === -1 ? [] : sectionsFor(data, indexOf(key));
  const labsOf = (key: string, section: string) => indexOf(key) === -1 ? [] : labGroups(data, indexOf(key), section);
  const sections = chosenGroup ? sectionsOf(choice.group) : [];
  const labs = chosenGroup && choice.section ? labsOf(choice.group, choice.section) : [];
  // Say which lab the groups are for ("English lab"), so the picker is not a mystery.
  const labLabel = labs.length ? labGroupLabel(data, indexOf(choice.group), choice.section) : 'Lab group';
  const ready = Boolean(choice.group && choice.section && (!labs.length || choice.lab));

  // Picking while no section is chosen yet (a first visit) keeps the form open
  // until Done, instead of jumping to the timetable on the last pick.
  const pick = (patch: Partial<Choice>) => {
    if (!ready) setEditing(true);
    applyPick(patch);
  };
  const applyPick = (patch: Partial<Choice>) => setChoice(current => {
    const next = { ...current, ...patch };
    if ('group' in patch) {
      const options = patch.group ? sectionsOf(patch.group) : [];
      next.section = options.length === 1 ? options[0] : '';
      next.lab = '';
      next.hidden = [];
    }
    if ('section' in patch) next.lab = '';
    return next;
  });

  // ---- My classes ----------------------------------------------------------
  // The section's classes. When FAST lists two courses in the same slot for one
  // section, they are electives: hidden until the student adds the ones they take.
  const section = useMemo(() => {
    if (!ready) return { own: [] as string[], electives: [] as [string, TimetableClass[]][] };
    const inSection = data.classes.filter(c => groupKey(c.group) === choice.group && (c.sections.includes(choice.section) || (choice.lab !== '' && c.sections.includes(choice.lab))));
    const parallel = new Set<string>();
    inSection.forEach(a => inSection.forEach(b => {
      if (a.course !== b.course && a.day === b.day && a.start === b.start) { parallel.add(offeringKey(a)); parallel.add(offeringKey(b)); }
    }));
    const electives = new Map<string, TimetableClass[]>();
    inSection.filter(c => parallel.has(offeringKey(c))).forEach(c => electives.set(offeringKey(c), [...(electives.get(offeringKey(c)) ?? []), c]));
    return { own: [...new Set(inSection.map(offeringKey))].filter(key => !parallel.has(key)), electives: [...electives.entries()] };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, choice.group, choice.section, choice.lab, ready]);

  const mine = useMemo(() => {
    const own = new Set(section.own.filter(key => !choice.hidden.includes(key))), added = new Set(choice.added);
    const seen = new Set<string>();
    return data.classes.filter(c => {
      const key = offeringKey(c);
      if (!added.has(key) && !(own.has(key) && groupKey(c.group) === choice.group && (c.sections.includes(choice.section) || (choice.lab !== '' && c.sections.includes(choice.lab))))) return false;
      // The same course twice in one slot (split across two rooms) shows once.
      const slot = `${c.course}|${c.day}|${c.start}`;
      if (seen.has(slot)) return false;
      seen.add(slot);
      return true;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, choice, section]);

  // Clashes only matter for courses the student added; the section's own
  // timetable is shown as FAST publishes it.
  const clashes = useMemo(() => {
    const added = new Set(choice.added);
    const map = new Map<TimetableClass, TimetableClass[]>();
    mine.forEach(a => {
      const others = mine.filter(b => b !== a && overlaps(a, b) && (added.has(offeringKey(a)) || added.has(offeringKey(b))));
      if (others.length) map.set(a, others);
    });
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mine, choice.added]);

  const myOfferings = useMemo(() => {
    const map = new Map<string, TimetableClass[]>();
    mine.forEach(c => map.set(offeringKey(c), [...(map.get(offeringKey(c)) ?? []), c]));
    return [...map.entries()];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mine]);

  // Courses from any section, for repeaters and electives.
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    const words = q.split(/\s+/);
    const map = new Map<string, TimetableClass[]>();
    data.classes.forEach(c => {
      const course = data.courses[c.course];
      const haystack = `${course.name} ${course.abbr} ${c.sections.join(' ')}`.toLowerCase();
      if (!words.every(w => haystack.includes(w))) return;
      const key = offeringKey(c);
      map.set(key, [...(map.get(key) ?? []), c]);
    });
    const taken = new Set(mine.map(offeringKey));
    return [...map.entries()].filter(([key]) => !taken.has(key)).slice(0, 12);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, data, mine]);

  const toggleOffering = (key: string, on: boolean) => setChoice(current => {
    const own = section.own.includes(key);
    if (on) return own ? { ...current, hidden: current.hidden.filter(k => k !== key) } : { ...current, added: [...new Set([...current.added, key])] };
    return own ? { ...current, hidden: [...new Set([...current.hidden, key])] } : { ...current, added: current.added.filter(k => k !== key) };
  });
  const hiddenOfferings = choice.hidden.filter(key => section.own.includes(key));
  const electivesToAdd = section.electives.filter(([key]) => !choice.added.includes(key));

  // ---- Current day and room filter time ------------------------------------
  const todayIndex = now ? (now.getDay() === 0 ? -1 : now.getDay() - 1) : -1;
  const minutesNow = now ? now.getHours() * 60 + now.getMinutes() : 0;

  // ---- Free rooms ----------------------------------------------------------
  const [roomDay, setRoomDay] = useState<number | null>(null);
  const [roomTime, setRoomTime] = useState('');
  const liveRoomDay = roomDay ?? (todayIndex >= 0 ? todayIndex : 0);
  const { groups, times, dayStart, dayEnd } = useMemo(() => {
    // Use the timetable's full teaching hours, including on quieter days.
    const dayStart = Math.min(...data.classes.map(c => c.start));
    const dayEnd = Math.max(...data.classes.map(c => c.end));
    const classes = data.classes.filter(c => c.day === liveRoomDay).sort((a, b) => a.start - b.start);
    const byTime = new Map<string, { start: number; end: number; rooms: typeof data.rooms }>();
    const times = new Set(data.classes.filter(c => !c.lab).map(c => c.start));
    function addGap(room: Timetable['rooms'][number], start: number, end: number) {
      if (start >= end) return;
      const key = `${start}-${end}`;
      const group = byTime.get(key) ?? { start, end, rooms: [] };
      group.rooms.push(room);
      byTime.set(key, group);
      times.add(start);
      if (end < dayEnd) times.add(end);
    }
    for (const room of data.rooms) {
      let freeFrom = dayStart;
      for (const c of classes) {
        if (c.room !== room.name) continue;
        addGap(room, freeFrom, c.start);
        freeFrom = Math.max(freeFrom, c.end);
      }
      addGap(room, freeFrom, dayEnd);
    }
    const groups = [...byTime.values()].sort((a, b) => a.start - b.start || b.end - a.end);
    return { groups, times: [...times].sort((a, b) => a - b), dayStart, dayEnd };
  }, [data, liveRoomDay]);
  const showNow = liveRoomDay === todayIndex && minutesNow >= dayStart && minutesNow < dayEnd;
  const timeFilter = roomTime === 'now' && !showNow ? '' : roomTime;
  const selectedTime = timeFilter === 'now' ? minutesNow : Number(timeFilter);
  const roomGroups = timeFilter
    ? groups.filter(group => group.start <= selectedTime && selectedTime < group.end)
    : groups;

  // ---- Rendering -----------------------------------------------------------
  const courseName = (c: TimetableClass) => data.courses[c.course].name;
  const visibleClasses = day === 'week' ? mine : mine.filter(c => c.day === day);
  const groupLabel = (index: number) => `${data.groups[index].program} ${/^20\d{2}$/.test(data.groups[index].batch) ? `(${data.groups[index].batch})` : ''}`.trim();
  const timesOf = (list: TimetableClass[]) => [...new Set(list.map(c => `${DAY_SHORT[c.day]} ${clock(c.start)}`))].join(', ');

  function selectBatch(batch: string) {
    const programs = groupOptions.filter(g => g.batch === batch);
    // Until a program is picked, remember just the batch ("2025|").
    pick({ group: programs.length === 1 ? programs[0].key : batch ? `${batch}|` : '' });
  }

  const classCard = (c: TimetableClass) => {
    const href = courseLinks[c.course];
    const name = courseName(c);
    const course = c.lab && !/\blab\b/i.test(name) ? `${name} Lab` : name;
    const title = c.note ? `${course} ${c.note}` : course;
    const clash = clashes.get(c);
    return <li key={`${c.day}-${c.start}-${c.room}-${c.course}`} className={styles.class}>
      <span className={styles.course}>
        {href ? <Link href={href} title="Past papers for this course">{title}</Link> : title}
      </span>
      <span className={styles.classDetails}>
        <span className={styles.time}>{timeParts(c.start, c.end)}</span>
        <span>{roomParts(roomLabel(c.room))}</span>
      </span>
      {clash && <span className={styles.clashNote}>Clashes with {[...new Set(clash.map(courseName))].join(', ')}</span>}
    </li>;
  };

  return <section className={styles.app} aria-label={`FAST ${data.campusName} timetable`}>
    <div className={styles.tabs} role="tablist" aria-label="Timetable">
      {([['mine', 'My timetable'], ['rooms', 'Free rooms']] as const).map(([id, label]) =>
        <button key={id} type="button" role="tab" id={`tt-tab-${id}`} aria-controls={`tt-panel-${id}`} aria-selected={tab === id} className={styles.tab}
          onPointerDown={event => { event.currentTarget.dataset.pointerFocus = ''; }}
          onKeyDown={event => { delete event.currentTarget.dataset.pointerFocus; }}
          onBlur={event => { delete event.currentTarget.dataset.pointerFocus; }}
          onClick={() => setTab(id)}>
          <TimetableIcon name={id} /><span>{label}</span>
        </button>)}
    </div>

    {tab === 'mine' && <div role="tabpanel" id="tt-panel-mine" aria-labelledby="tt-tab-mine" className={styles.panel} suppressHydrationWarning>
      {/* Before the saved section loads: a returning visitor sees placeholder
          cards (the inline script marks this panel before the first paint), a new
          visitor sees the form straight away. Nothing flashes either way. */}
      {!loaded && <>
        {bootScript && <script id="tt-boot" dangerouslySetInnerHTML={{ __html: `try{var p=new URLSearchParams(location.search),s=JSON.parse(localStorage.getItem(${JSON.stringify(storageKey)})||'null');if(p.get('group')||(s&&s.section))document.currentScript.parentElement.dataset.saved=''}catch(e){}` }} />}
        <ul className={styles.skeleton} aria-hidden="true">
          {[0, 1, 2].map(i => <li key={i} className={styles.class}><span /><span /></li>)}
        </ul>
      </>}
      {(!ready || editing) && <div className={`${styles.setup} ${loaded ? '' : styles.pending}`} data-first-visit={hasTimetable ? undefined : ''}>
        {/* Phones only: a short heading so the form fills its box. */}
        <div className={styles.setupIntro} aria-hidden="true">
          <strong>{hasTimetable ? 'Change your section' : 'Find your classes'}</strong>
          <span>Pick your batch, program and section.</span>
        </div>
        <fieldset className={styles.batches}>
          <legend>Batch</legend>
          <div className={styles.batchOptions}>
            {batches.map(batch => {
              const label = batchLabel(batch);
              const [name, semester] = label.split(' · ');
              const selected = chosenBatch === batch;
              return <button key={batch} type="button" aria-pressed={selected} aria-label={label}
                onClick={() => selectBatch(selected ? '' : batch)}>
                <span>{name}{semester && <small>{semester}</small>}</span>
                <span className={styles.indicator} aria-hidden="true" />
              </button>;
            })}
          </div>
        </fieldset>
        <label className={`${styles.field} ${styles.mobileBatch}`}>
          <span>Batch</span>
          <span className={styles.select}>
            <FilterSelect value={chosenBatch} onChange={event => selectBatch(event.target.value)}>
              <option value="">Select</option>
              {batches.map(batch => <option key={batch} value={batch}>{batchLabel(batch)}</option>)}
            </FilterSelect>
          </span>
        </label>
        <div className={styles.fields}>
          <label className={styles.field}><span>Program</span><span className={styles.select}>
            <FilterSelect value={chosenGroup ? choice.group : ''} disabled={!chosenBatch} onChange={event => pick({ group: event.target.value || `${chosenBatch}|` })}>
              <option value="">Select</option>
              {groupOptions.filter(g => g.batch === chosenBatch).map(g => <option key={g.key} value={g.key}>{g.program}</option>)}
            </FilterSelect></span></label>
          <label className={styles.field}><span>Section</span><span className={styles.select}>
            <FilterSelect value={choice.section} disabled={!chosenGroup} onChange={event => pick({ section: event.target.value })}>
              <option value="">Select</option>
              {sections.map(section => <option key={section} value={section}>{section}</option>)}
            </FilterSelect></span></label>
          {labs.length > 0 && <label className={styles.field}><span>{labLabel}</span><span className={styles.select}>
            <FilterSelect value={choice.lab} onChange={event => pick({ lab: event.target.value })}>
              <option value="">Select</option>
              {labs.map(lab => <option key={lab} value={lab}>{lab}</option>)}
            </FilterSelect></span></label>}
        </div>
        <button type="button" className="primary-button" disabled={!ready} onClick={() => { setEditing(false); setHasTimetable(true); }}>Done</button>
      </div>}

      {ready && !editing && <>
        <div className={styles.scheduleBar}>
          <div className={styles.weekdays} role="radiogroup" aria-label="Show classes for">
            {[...data.days, 'Full week'].map((name, index) => {
              const period = index === data.days.length ? 'week' : index;
              return <label key={name}
                onPointerDown={event => { event.currentTarget.dataset.pointerFocus = ''; }}
                onKeyDown={event => { delete event.currentTarget.dataset.pointerFocus; }}
                onBlur={event => { delete event.currentTarget.dataset.pointerFocus; }}>
                <input className="sr-only" type="radio" name="schedule-period" aria-label={name}
                  checked={day === period} onChange={() => setDay(period)} />
                <span className={styles.fullDay}>{name}</span>
                <span className={styles.shortDay}>{period === 'week' ? 'Week' : DAY_SHORT[index]}</span>
              </label>;
            })}
          </div>
          <button type="button" className={styles.edit} aria-label="Edit timetable" title="Edit timetable" onClick={() => setEditing(true)}>
            <TimetableIcon name="edit" />
          </button>
        </div>
        <div key={day} className={styles.scheduleResults} role="region"
          aria-label={day === 'week' ? 'Full week of classes' : `${data.days[day]} classes`} tabIndex={0}>
          {clashes.size > 0 && <p className={styles.clashCount}>{clashes.size} classes clash</p>}

          {day !== 'week' && <>
            {SHOW_COURSE_EDITOR && electivesToAdd.length > 0 && <p className={styles.hint}>Electives are hidden. Add yours under &quot;Add or remove courses&quot;.</p>}
            {visibleClasses.length > 0
              ? <ul className={styles.list}>{visibleClasses.map(classCard)}</ul>
              : <p className={styles.empty}>No classes on {data.days[day]}<small>{data.classes.length ? 'Enjoy the day off' : 'FAST’s timetable has no classes this week'}</small></p>}
          </>}

          {day === 'week' && <div className={styles.week}>
            {data.days.map((name, index) => <section key={name} aria-label={name}>
              <h3>{name}</h3>
              {mine.some(c => c.day === index) ? <ul className={styles.list}>{mine.filter(c => c.day === index).map(c => classCard(c))}</ul> : <p className={styles.empty}>No classes</p>}
            </section>)}
          </div>}

          {SHOW_COURSE_EDITOR && <details className={styles.custom}>
            <summary><TimetableIcon name="adjust" />Add or remove courses<Icon name="chevron" size={18} /></summary>
            {electivesToAdd.length > 0 && <>
              <h3 className={styles.subhead}>Electives in {choice.section}</h3>
              <ul className={styles.results}>{electivesToAdd.map(([key, list]) =>
                <li key={key}>
                  <span><strong>{courseName(list[0])}</strong><small>{timesOf(list)}</small></span>
                  <button type="button" className="text-button" onClick={() => toggleOffering(key, true)}>Add</button>
                </li>)}
              </ul>
            </>}
            <h3 className={styles.subhead}>Another section</h3>
            <div className={styles.search}>
              <Icon name="search" size={18} />
              <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search a course, e.g. Data Structures" aria-label="Search courses" />
            </div>
            {results.length > 0 && <ul className={styles.results}>{results.map(([key, list]) => {
              const clash = list.some(a => mine.some(b => overlaps(a, b)));
              return <li key={key}>
                <span><strong>{courseName(list[0])}</strong><small>{groupLabel(list[0].group)} · {list[0].sections.join(', ')} · {timesOf(list)}</small>{clash && <small className={styles.clashText}>Clashes with your timetable</small>}</span>
                <button type="button" className="text-button" onClick={() => { toggleOffering(key, true); setQuery(''); }}>Add</button>
              </li>;
            })}</ul>}
            {query.trim().length >= 2 && !results.length && <p className={styles.hint}>No other sections found.</p>}
            <h3 className={styles.subhead}>Your courses</h3>
            <ul className={styles.results}>{myOfferings.map(([key, list]) =>
              <li key={key}>
                <span><strong>{courseName(list[0])}</strong><small>{list[0].sections.join(', ')} · {timesOf(list)}</small></span>
                <button type="button" className="text-button" onClick={() => toggleOffering(key, false)}>Remove</button>
              </li>)}
            </ul>
            {hiddenOfferings.length > 0 && <p className={styles.hint}>{hiddenOfferings.length} removed. <button type="button" className="text-button" onClick={() => setChoice(c => ({ ...c, hidden: [] }))}>Bring them back</button></p>}
          </details>}
        </div>
      </>}
    </div>}

    {tab === 'rooms' && <div role="tabpanel" id="tt-panel-rooms" aria-labelledby="tt-tab-rooms" className={`${styles.panel} ${styles.rooms}`}>
      <div className={styles.fields}>
        <label className={styles.field}><span>Day</span><span className={styles.select}>
          <FilterSelect value={liveRoomDay} onChange={event => {
            setRoomDay(Number(event.target.value));
            setRoomTime('');
          }}>
            {data.days.map((name, index) => <option key={name} value={index}>{name}</option>)}
          </FilterSelect></span></label>
        <label className={styles.field}><span>Time</span><span className={styles.select}>
          <FilterSelect value={timeFilter} onChange={event => setRoomTime(event.target.value)}>
            <option value="">Any time</option>
            {showNow && <option value="now">Now</option>}
            {times.map(time => <option key={time} value={time}>{roomClock(time)}</option>)}
          </FilterSelect></span></label>
      </div>
      <div key={`${liveRoomDay}-${timeFilter}`} className={styles.roomResults} role="region" aria-label="Available rooms" tabIndex={0}>
        {roomGroups.length === 0 && <p className={styles.empty}>No rooms free at this time.</p>}
        {roomGroups.map(({ start, end, rooms }) => <section key={`${start}-${end}`} className={styles.roomGroup}>
          <h3>{timeRange(start, end)}</h3>
          <ul>{rooms.map(room => <li key={room.name} title={room.place} className={room.name.length > 6 ? styles.longRoom : undefined}>
            {room.name}
          </li>)}</ul>
        </section>)}
      </div>
    </div>}

  </section>;
}
