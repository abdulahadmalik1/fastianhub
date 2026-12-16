import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import FaqToggle from '@/components/FaqToggle';
import Icon from '@/components/Icon';
import StructuredData from '@/components/StructuredData';
import TimetableApp from '@/components/TimetableApp';
import TimetableSyncStatus from '@/components/TimetableSyncStatus';
import timetable from '@/components/TimetableApp.module.css';
import styles from '@/components/GpaPage.module.css';
import { courseLinksFor, formatUpdated, liveCampuses, loadTimetable, timetableCampuses } from '@/lib/timetable/data';
import { batchLabel, pickableGroups, sectionsOf } from '@/lib/timetable/helpers';
import type { Timetable } from '@/lib/timetable/types';
import { pageMetadata } from '@/lib/seo';
import { SITE_NAME, SITE_URL } from '@/lib/site-config';

type Props = { params: Promise<{ campus: string }> };

/** "8:30 – 9:50 AM", "1:00 – 2:20 PM" */
function slotLabel(start: number, end: number) {
  const clock = (m: number) => `${Math.floor(m / 60) % 12 || 12}:${String(m % 60).padStart(2, '0')}`;
  const half = (m: number) => (m < 720 ? 'AM' : 'PM');
  return half(start) === half(end) ? `${clock(start)} – ${clock(end)} ${half(end)}` : `${clock(start)} ${half(start)} – ${clock(end)} ${half(end)}`;
}

/** The standard slots in the sheet: 80-minute theory classes and 165-minute labs used at least 20 times. */
function standardSlots(data: Timetable, minutes: number) {
  const counts = new Map<string, number>();
  for (const c of data.classes) if (c.end - c.start === minutes) counts.set(`${c.start}-${c.end}`, (counts.get(`${c.start}-${c.end}`) ?? 0) + 1);
  return [...counts].filter(([, n]) => n >= 20).map(([key]) => key.split('-').map(Number)).sort((a, b) => a[0] - b[0]).map(([start, end]) => slotLabel(start, end));
}

/** Programs, each with its batches and sections, for the text under the tool. */
function programSections(data: Timetable) {
  const programs = new Map<string, { batch: string; sections: string[] }[]>();
  for (const group of pickableGroups(data)) {
    const sections = sectionsOf(data, group.index);
    if (!/^20\d{2}$/.test(group.batch) || sections.length === 0) continue;
    programs.set(group.program, [...(programs.get(group.program) ?? []), { batch: batchLabel(data.semester, group.batch), sections }]);
  }
  return [...programs].sort(([a], [b]) => a.localeCompare(b));
}

export const dynamicParams = false;

export function generateStaticParams() {
  return liveCampuses().map(campus => ({ campus: campus.slug }));
}

function details(slug: string) {
  const campus = timetableCampuses.find(item => item.slug === slug && item.live);
  if (!campus) notFound();
  const data = loadTimetable(campus.slug);
  const path = `/timetable/${campus.slug}`;
  const title = `FAST NUCES ${campus.name} Timetable ${data.semester}: Generator, Classes & Free Rooms | FastianHub`;
  const description = `Your FAST ${campus.name} ${data.semester} timetable in seconds: pick your batch, program and section to see every class, time and room, day by day, and find free rooms. ${data.school}, read from FAST's official sheet.`;
  return { campus, data, path, title, description };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { title, description, path } = details((await params).campus);
  return pageMetadata(title, description, path);
}

export default async function CampusTimetablePage({ params }: Props) {
  const { campus, data, path, description } = details((await params).campus);
  const url = `${SITE_URL}${path}`;
  const updated = formatUpdated(data.changedAt);
  const programs = [...new Set(pickableGroups(data).filter(group => /^20\d{2}$/.test(group.batch)).map(group => group.program.replace(/^BS\s+/, '')))];

  const about = `FAST NUCES ${campus.name} ${data.semester} timetable for BS ${programs.join(', ')}, MS and PhD, from FAST's official sheet: your classes and rooms, a clash check, and free rooms.`;

  const theorySlots = standardSlots(data, 80);
  const labSlots = standardSlots(data, 165);
  const programList = programSections(data);
  const msPrograms = pickableGroups(data).filter(group => !/^20\d{2}$/.test(group.batch) && !/Electives/i.test(group.program)).map(group => group.program);
  const courseLinks = courseLinksFor(data);
  const taught = new Set(data.classes.filter(c => /^(20\d{2}|MS|PhD)$/.test(data.groups[c.group].batch)).map(c => c.course));
  const courseList = [...new Map([...taught]
    // Only full names: courses the sheet gives as a short code ("DB & OS") are left out unless they have a page.
    .map(index => ({ name: data.courses[index].name, href: courseLinks[index], known: data.courses[index].name !== data.courses[index].abbr }))
    .filter(course => course.known || course.href)
    .map(course => [course.name.toLowerCase(), course] as const)).values()]
    .sort((a, b) => a.name.localeCompare(b.name));

  const sectionsText = programList.map(([program, batches]) => `${program}: ${batches.map(item => `${item.batch}: ${item.sections.join(', ')}`).join('; ')}`).join('. ')
    + (msPrograms.length > 0 ? `. MS and PhD: ${msPrograms.join(', ')}.` : '.');

  // Every answer is in the page's HTML, so Google reads it even while the question is closed.
  const faqs: { q: string; a: string; body?: React.ReactNode }[] = [
    { q: `Is this the official FAST ${campus.name} timetable?`, a: `It is read from FAST's official ${campus.name} timetable sheet, so the classes, times and rooms are FAST's. Last updated ${updated}.` },
    { q: `How do I make my own FAST ${campus.name} timetable?`, a: 'Pick your batch, program and section (and your lab group if your section has one). Your classes for every day appear straight away, with times and rooms, and your choice is saved on your device for next time.' },
    { q: `What are the class timings at FAST ${campus.name}?`, a: `Theory classes run in 80-minute slots: ${theorySlots.join(', ')}. Labs take three slots: ${labSlots.join(', ')}.` },
    { q: `Which programs and sections are in the ${data.semester} timetable?`, a: sectionsText,
      body: <dl className={timetable.sectionList}>
        {programList.map(([program, batches]) => <div key={program}>
          <dt>{program}</dt>
          {batches.map(item => <dd key={item.batch}>{item.batch}: {item.sections.join(', ')}</dd>)}
        </div>)}
        {msPrograms.length > 0 && <div><dt>MS and PhD</dt><dd>{msPrograms.join(', ')}</dd></div>}
      </dl> },
    { q: 'Does it show my lab group?', a: 'Yes. When a section\'s labs are split into groups, like SE-D1 and SE-D2, you pick your lab group and only your own lab shows.' },
    { q: 'Can I see my whole week at once?', a: 'On a computer, choose Full week to see every day together. On a phone the timetable opens on today, and you tap any day to see it.' },
    { q: 'Does it work on my phone?', a: 'Yes. It works in any phone browser with nothing to install, and it remembers your section, so next time it opens straight to your classes.' },
    { q: `How do I find a free room at FAST ${campus.name}?`, a: 'Open the Free rooms tab to see every room with no class right now, or at any day and time you pick.' },
    { q: `Which courses are in the ${data.semester} timetable?`, a: `${courseList.map(course => course.name).join(', ')}.`,
      body: <>
        <p>Each linked course opens its FAST past papers.</p>
        <ul className={timetable.courseList}>
          {courseList.map(course => <li key={course.name}>{course.href ? <Link href={course.href}>{course.name}</Link> : course.name}</li>)}
        </ul>
      </> },
    { q: 'Does it cover the School of Engineering and School of Management?', a: `Not yet. This timetable covers the ${data.school}: BS ${programs.join(', ')}, MS and PhD.` },
    { q: 'When will the next semester\'s timetable be here?', a: 'As soon as FAST publishes the new timetable sheet, usually in the week before classes start. The page then shows the new semester.' },
  ];

  return <div className={`app-shell ${styles.page}`}>
    <StructuredData data={{
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      '@id': `${url}#app`,
      name: `FAST NUCES ${campus.name} Timetable`,
      url,
      description,
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'Any',
      featureList: ['Section timetable for every batch, program and section', 'Lab group timetables', 'Day-by-day and full-week views', 'Free room finder by day and time'],
      dateModified: data.changedAt,
      inLanguage: 'en',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'PKR' },
      isPartOf: { '@id': `${SITE_URL}/#website` },
      publisher: { '@type': 'Organization', name: SITE_NAME, url: `${SITE_URL}/` },
    }} />
    <StructuredData data={{
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map(faq => ({ '@type': 'Question', name: faq.q, acceptedAnswer: { '@type': 'Answer', text: faq.a } })),
    }} />
    <StructuredData data={{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: SITE_NAME, item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'FAST timetable', item: `${SITE_URL}/timetable` },
      { '@type': 'ListItem', position: 3, name: `${campus.name} timetable`, item: url },
    ] }} />
    <a className="skip-link" href="#timetable">Skip to the timetable</a>
    <header className="site-header"><div className={`header-inner ${styles.bar}`}>
      <Link href="/" className="brand" aria-label="FastianHub home"><span className="brand-mark"><Icon name="book" size={22} /></span><span>Fastian<span className="brand-light">Hub</span><small>THE STUDENT ARCHIVE</small></span></Link>
    </div></header>

    <main className={styles.main}>
      <div className={`${styles.firstView} ${timetable.firstView}`}>
        <div className={timetable.sheet}>
          <header className={timetable.intro}>
            <h1><span>FAST NUCES {campus.name}</span> Timetable <em>{data.semester}</em></h1>
            <TimetableSyncStatus />
          </header>

          <div id="timetable"><TimetableApp data={data} courseLinks={courseLinksFor(data)} /></div>
        </div>
        <a className={timetable.more} href="#about-timetable" aria-label="More about this timetable">
          More <Icon name="chevron" size={19} />
        </a>
      </div>

      <article id="about-timetable" className={`${styles.guide} ${timetable.aboutTimetable}`}>
        <p>{about}</p>

        {/* Phones only: everything below folds into one line that opens on tap. */}
        <input type="checkbox" id="about-more" className={timetable.aboutToggle} />
        <label htmlFor="about-more" className={timetable.aboutMore}>About<Icon name="chevron" size={16} /></label>
        <div className={timetable.aboutBody}>
          <section aria-labelledby="questions" className={`${styles.foldAlways} ${styles.foldPcOnly}`}>
            <h2 id="questions">Questions</h2>
            <FaqToggle />
            <div className={styles.faqs}>
              {/* On phones the note above shows as this first question instead. */}
              <details className={timetable.aboutItem}><summary>What does this timetable cover?<Icon name="chevron" size={16} /></summary><p>{about}</p></details>
              {faqs.map(faq => <details key={faq.q}><summary>{faq.q}<Icon name="chevron" size={16} /></summary>{faq.body ? <div className={timetable.answer}>{faq.body}</div> : <p>{faq.a}</p>}</details>)}
            </div>
          </section>
        </div>

        <p className={`${styles.sources} ${timetable.sourceNote}`}>
          <span>Source: <a href={data.source.url} rel="noopener" target="_blank">FAST {campus.name}&apos;s official sheet</a>.</span>{' '}
          <span>Not affiliated with FAST-NUCES.</span>
        </p>
      </article>
    </main>
  </div>;
}
