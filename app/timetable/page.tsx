import Link from 'next/link';
import FaqToggle from '@/components/FaqToggle';
import Icon from '@/components/Icon';
import StructuredData from '@/components/StructuredData';
import styles from '@/components/GpaPage.module.css';
import roadmap from '@/components/RoadmapPage.module.css';
import { formatUpdated, liveCampuses, loadTimetable, timetableCampuses } from '@/lib/timetable/data';
import { pageMetadata } from '@/lib/seo';
import { SITE_NAME, SITE_URL } from '@/lib/site-config';

const live = liveCampuses().map(campus => ({ ...campus, data: loadTimetable(campus.slug) }));
const semester = live[0]?.data.semester ?? '';
const title = `FAST NUCES Timetable ${semester}: Class Schedule & Free Rooms | FastianHub`;
const description = `FAST NUCES ${semester} timetable: your class schedule by batch, program and section, day by day, plus free rooms, read from FAST's official sheets.`;
const path = '/timetable';
const url = `${SITE_URL}${path}`;

export const metadata = pageMetadata(title, description, path);

const faqs: { q: string; a: string }[] = [
  { q: 'Which FAST campuses are covered?', a: `${live.map(campus => `${campus.name} (${campus.coverage})`).join(', ')}. More campuses are added once their timetable can be read automatically.` },
  { q: 'Where does the timetable come from?', a: 'From the official timetable sheets FAST publishes for each campus. FastianHub is an independent student project, not affiliated with FAST-NUCES.' },
  { q: 'Can I find a free classroom?', a: 'Yes. Open your campus and choose Free rooms to see the rooms with no class now, or at any time you pick.' },
]

export default function TimetableHubPage() {
  return <div className={`app-shell ${styles.page}`}>
    <StructuredData data={{
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      '@id': `${url}#webpage`,
      url,
      name: title,
      description,
      inLanguage: 'en',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      mainEntity: { '@type': 'ItemList', itemListElement: live.map((campus, index) => ({ '@type': 'ListItem', position: index + 1, name: `FAST ${campus.name} timetable`, url: `${SITE_URL}/timetable/${campus.slug}` })) },
    }} />
    <StructuredData data={{
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map(faq => ({ '@type': 'Question', name: faq.q, acceptedAnswer: { '@type': 'Answer', text: faq.a } })),
    }} />
    <StructuredData data={{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: SITE_NAME, item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'FAST timetable', item: url },
    ] }} />
    <a className="skip-link" href="#campuses">Skip to the campuses</a>
    <header className="site-header"><div className={`header-inner ${styles.bar}`}>
      <Link href="/" className="brand" aria-label="FastianHub home"><span className="brand-mark"><Icon name="book" size={22} /></span><span>Fastian<span className="brand-light">Hub</span><small>THE STUDENT ARCHIVE</small></span></Link>
    </div></header>

    <main className={styles.main}>
      <header className={`${styles.intro} ${roadmap.intro}`}>
        <h1>FAST NUCES Timetable {semester}</h1>
        <p className={styles.lead}>Your classes and free rooms from FAST&apos;s official sheets.</p>
      </header>

      <article className={styles.guide}>
        <section id="campuses" aria-labelledby="campuses-title">
          <h2 id="campuses-title">Choose your campus</h2>
          <div className={roadmap.programs}>
            {live.map(campus => <Link key={campus.slug} href={`/timetable/${campus.slug}`}>
              <strong>FAST {campus.name} timetable</strong>
              <span>{campus.coverage} · updated {formatUpdated(campus.data.changedAt)}</span>
              <Icon name="arrow" size={18} />
            </Link>)}
          </div>
          <p>Coming soon: {timetableCampuses.filter(campus => !campus.live).map(campus => campus.name).join(' and ')}.</p>
        </section>

        <section aria-labelledby="questions" className={styles.foldAlways}>
          <h2 id="questions">Questions</h2>
          <FaqToggle />
          <div className={styles.faqs}>
            {faqs.map(faq => <details key={faq.q}><summary>{faq.q}<Icon name="chevron" size={16} /></summary><p>{faq.a}</p></details>)}
          </div>
        </section>

        <p className={styles.sources}>FastianHub is an independent student project, not affiliated with FAST-NUCES.</p>
      </article>
    </main>
  </div>;
}
