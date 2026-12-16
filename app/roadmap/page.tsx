import Link from 'next/link';
import FaqToggle from '@/components/FaqToggle';
import Icon from '@/components/Icon';
import StructuredData from '@/components/StructuredData';
import styles from '@/components/GpaPage.module.css';
import roadmap from '@/components/RoadmapPage.module.css';
import { STUDY_PLANS_SOURCE_URL } from '@/lib/gpa';
import { campusNames, campusOrder, PROGRAMS_SOURCE_URL, ROADMAPS_CHECKED, roadmaps, schools } from '@/lib/roadmaps';
import { pageMetadata } from '@/lib/seo';
import { SITE_NAME, SITE_URL } from '@/lib/site-config';

const title = 'FAST NUCES Roadmaps: Study Plans for All 12 BS Programs | FastianHub';
const description = 'Semester-by-semester roadmaps for all 12 FAST NUCES BS programs: BS CS, SE, AI, Data Science, Cyber Security, BBA, FinTech and engineering, with credit hours and campuses.';
const path = '/roadmap';
const url = `${SITE_URL}${path}`;

export const metadata = pageMetadata(title, description, path);

const credits = roadmaps.map(program => program.totalCredits);
const campusCounts = campusOrder.map(code => ({ code, count: roadmaps.filter(program => program.campuses.includes(code)).length }));
const everywhere = roadmaps.filter(program => program.campuses.length === campusOrder.length).map(program => program.short);

const faqs: { q: string; a: string }[] = [
  { q: 'Which BS programs does FAST NUCES offer?', a: `Twelve: ${roadmaps.map(program => program.short).join(', ')}.` },
  { q: 'Which programs are offered at every FAST campus?', a: `${everywhere.join(', ')} are offered at all six campuses: ${campusOrder.map(code => campusNames[code].name).join(', ')}. ${campusCounts.map(({ code, count }) => `${campusNames[code].name} offers ${count}`).join(', ')}.` },
  { q: 'How many credit hours is a FAST NUCES degree?', a: `Between ${Math.min(...credits)} and ${Math.max(...credits)} credit hours over 8 semesters. Computing degrees are 134 (including a 1 credit hour internship), business degrees 136 (including a 3 credit hour internship), and engineering degrees 139 to 140.` },
  { q: 'Do all FAST campuses follow the same roadmap?', a: 'Yes. The study plan is set for the university, so a program has the same courses and credit hours at every campus that offers it. Which electives run in a given semester can differ by campus.' },
  { q: 'Where do these roadmaps come from?', a: 'From the tentative study plans in FAST’s Prospectus 2026, checked against each program’s page on nu.edu.pk. Departments can still change the order or the electives on offer, so check Flex when you register.' },
];

export default function RoadmapsPage() {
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
      mainEntity: { '@type': 'ItemList', itemListElement: roadmaps.map((program, index) => ({ '@type': 'ListItem', position: index + 1, name: `${program.short} roadmap`, url: `${SITE_URL}/roadmap/${program.slug}` })) },
    }} />
    <StructuredData data={{
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map(faq => ({ '@type': 'Question', name: faq.q, acceptedAnswer: { '@type': 'Answer', text: faq.a } })),
    }} />
    <StructuredData data={{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: SITE_NAME, item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'FAST roadmaps', item: url },
    ] }} />
    <a className="skip-link" href="#computing">Skip to the programs</a>
    <header className="site-header"><div className={`header-inner ${styles.bar}`}>
      <Link href="/" className="brand" aria-label="FastianHub home"><span className="brand-mark"><Icon name="book" size={22} /></span><span>Fastian<span className="brand-light">Hub</span><small>THE STUDENT ARCHIVE</small></span></Link>
      <Link href="/" className="text-button">Past papers <Icon name="arrow" size={18} /></Link>
    </div></header>

    <main className={styles.main}>
      <header className={`${styles.intro} ${roadmap.intro}`}>
        <h1>FAST NUCES Roadmaps</h1>
        <p className={styles.lead}>Semester-by-semester study plans for all 12 BS programs, with every course, its credit hours and past papers.</p>
      </header>

      <article className={styles.guide}>
        {schools.map(school => <section key={school} id={school.toLowerCase()} aria-labelledby={`${school.toLowerCase()}-title`}>
          <h2 id={`${school.toLowerCase()}-title`}>{school}</h2>
          <div className={roadmap.programs}>
            {roadmaps.filter(program => program.school === school).map(program => <Link key={program.slug} href={`/roadmap/${program.slug}`}>
              <strong>{program.short} roadmap</strong>
              <span>{program.totalCredits} credit hours · {program.campuses.length === campusOrder.length ? 'all campuses' : program.campuses.map(code => campusNames[code].name).join(', ')}</span>
              <Icon name="arrow" size={18} />
            </Link>)}
          </div>
        </section>)}

        <section aria-labelledby="campuses">
          <h2 id="campuses">Programs at each campus</h2>
          <p>Which FAST campus offers which BS program, from FAST&apos;s admissions page.</p>
          <div className={`${styles.tableWrap} ${roadmap.matrix}`}>
            <table>
              <thead><tr><th scope="col">Program</th>{campusOrder.map(code => <th scope="col" key={code}><abbr title={campusNames[code].name}>{code}</abbr></th>)}</tr></thead>
              <tbody>{roadmaps.map(program => <tr key={program.slug}>
                <th scope="row"><Link href={`/roadmap/${program.slug}`}>{program.short}</Link></th>
                {campusOrder.map(code => <td key={code}>{program.campuses.includes(code) ? <span aria-label={`Offered at ${campusNames[code].name}`}>✓</span> : <span aria-label={`Not offered at ${campusNames[code].name}`}>–</span>}</td>)}
              </tr>)}</tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="questions">
          <h2 id="questions">Questions</h2>
          <FaqToggle />
          <div className={styles.faqs}>
            {faqs.map(faq => <details key={faq.q}><summary>{faq.q}<Icon name="chevron" size={16} /></summary><p>{faq.a}</p></details>)}
          </div>
        </section>

        <section aria-labelledby="gpa" className={styles.cta}>
          <h2 id="gpa">Work out your GPA</h2>
          <p>Pick your program and semester in the GPA calculator and every course on your roadmap fills in with its credit hours.</p>
          <Link href="/gpa-calculator" className="primary-button">Open the GPA calculator <Icon name="arrow" size={18} /></Link>
        </section>

        <p className={styles.sources}>Sources: FAST&apos;s <a href={STUDY_PLANS_SOURCE_URL} rel="noopener" target="_blank">Prospectus 2026 study plans</a> and <a href={PROGRAMS_SOURCE_URL} rel="noopener" target="_blank">programs by campus</a>. Last checked {ROADMAPS_CHECKED}. FastianHub is an independent student project, not affiliated with FAST-NUCES.</p>
      </article>
    </main>

    <footer className={`site-footer ${styles.footer}`}><nav aria-label="Community links"><Link href="/">Past papers</Link><Link href="/gpa-calculator">GPA calculator</Link><Link href="/fast-grading-system">Grading system</Link><Link href="/credits">Credits</Link></nav></footer>
  </div>;
}
