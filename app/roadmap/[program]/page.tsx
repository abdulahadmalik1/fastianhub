import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import FaqToggle from '@/components/FaqToggle';
import Icon from '@/components/Icon';
import StructuredData from '@/components/StructuredData';
import styles from '@/components/GpaPage.module.css';
import roadmap from '@/components/RoadmapPage.module.css';
import { STUDY_PLANS_SOURCE_URL } from '@/lib/gpa';
import { coursePageFor } from '@/lib/roadmap-links';
import { campusNames, formatCredits, getRoadmap, ordinal, PROGRAMS_SOURCE_URL, ROADMAPS_CHECKED, roadmaps, type Roadmap } from '@/lib/roadmaps';
import { pageMetadata } from '@/lib/seo';
import { SITE_NAME, SITE_URL } from '@/lib/site-config';

type Props = { params: Promise<{ program: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return roadmaps.map(program => ({ program: program.slug }));
}

// BS CS's Technopreneurship stream, as listed on FAST's BS(CS) program page.
const technopreneurship = [
  'Technology Venture Design & Innovation', 'Software Product Management', 'Digital Business Models & Platform Engineering',
  'Entrepreneurial Software Engineering', 'Scalable Software Systems & Architecture', 'AI for Business Applications',
  'Applied Deep Learning for Intelligent Systems', 'Agentic AI Systems & Autonomous Applications', 'Data-Driven Decision Making for Startups',
  'Growth Hacking & Agent based Marketing Technologies', 'Tech Venture Finance', 'Technology Business Development & Pre-Sales Engineering', 'Software Metrics',
];

const listNames = (names: string[]) => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

function details(slug: string) {
  const program = getRoadmap(slug);
  if (!program) notFound();
  const path = `/roadmap/${program.slug}`;
  const named = program.abbr === program.short ? program.short : `${program.short} (${program.abbr})`;
  const title = `FAST NUCES ${named} Roadmap & Study Plan | FastianHub`;
  const description = `FAST NUCES ${named} roadmap: semester-wise courses, course codes and credit hours for all 8 semesters (${program.totalCredits} in total) from the 2026 study plan, with past papers for each course.`;
  return { program, path, title, description };
}

function faqsFor(program: Roadmap) {
  const credits = program.semesters.map(semester => semester.credits);
  const heaviest = program.semesters.reduce((best, semester) => semester.credits > best.credits ? semester : best);
  const campuses = program.campuses.map(code => campusNames[code].name);
  const faqs = [
    { q: `How many credit hours is ${program.short} at FAST NUCES?`, a: `${program.totalCredits} credit hours over 8 semesters: ${program.planCredits} in the semester plan${program.internshipCredits ? ` plus a ${program.internshipCredits} credit hour internship` : ''}. Semesters range from ${Math.min(...credits)} to ${Math.max(...credits)} credit hours.` },
    { q: `Which FAST campuses offer ${program.short}?`, a: campuses.length === 1 ? `Only the ${campuses[0]} campus offers ${program.short}.` : `${program.short} is offered at ${campuses.length} campuses: ${listNames(campuses)}. All campuses follow the same study plan.` },
    { q: `What courses are in the first semester of ${program.short} at FAST?`, a: `${listNames(program.semesters[0].courses.map(course => `${course.name} (${formatCredits(course)})`))}, for ${program.semesters[0].credits} credit hours in total.` },
    { q: `Which semester of ${program.short} has the most credit hours?`, a: `The ${ordinal(heaviest.number)} semester, with ${heaviest.credits} credit hours.${heaviest.credits >= 19 ? ' Plan your workload for it early.' : ''}` },
  ];
  if (program.school === 'Computing') faqs.push({ q: `When can I do the internship in ${program.short}?`, a: `The ${program.internshipCredits} credit hour computing internship can be registered in any semester after the third, up to the eighth. Its grade counts in the CGPA of your completed degree, but not in your semester GPA or merit position.` });
  else if (program.internshipCredits) faqs.push({ q: `Does ${program.short} at FAST have an internship?`, a: `Yes. The study plan lists a ${program.internshipCredits} credit hour internship in the eighth semester, which is how the degree reaches ${program.totalCredits} credit hours.` });
  faqs.push({ q: 'Is this the latest FAST study plan?', a: `It follows FAST's Prospectus 2026, which calls these tentative study plans. Departments can change the order or the electives offered, so check your department's announcements and Flex when you register.` });
  return faqs;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { title, description, path } = details((await params).program);
  return pageMetadata(title, description, path);
}

export default async function RoadmapRoute({ params }: Props) {
  const { program, path, description } = details((await params).program);
  const url = `${SITE_URL}${path}`;
  const faqs = faqsFor(program);
  const others = roadmaps.filter(other => other.school === program.school && other.slug !== program.slug);

  return <div className={`app-shell ${styles.page}`}>
    <StructuredData data={{
      '@context': 'https://schema.org',
      '@type': 'EducationalOccupationalProgram',
      '@id': `${url}#program`,
      name: program.name,
      alternateName: [program.short, program.abbr],
      url,
      description,
      sameAs: program.officialUrl,
      educationalCredentialAwarded: program.name,
      numberOfCredits: program.totalCredits,
      timeToComplete: 'P4Y',
      educationalProgramMode: 'full-time',
      provider: { '@type': 'CollegeOrUniversity', name: 'National University of Computer and Emerging Sciences', alternateName: 'FAST NUCES', sameAs: 'https://www.nu.edu.pk/' },
      hasCourse: program.semesters.flatMap(semester => semester.courses).map(course => ({
        '@type': 'Course', name: course.name, ...(course.code ? { courseCode: course.code } : {}),
        provider: { '@type': 'CollegeOrUniversity', name: 'FAST NUCES' },
      })),
    }} />
    <StructuredData data={{
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map(faq => ({ '@type': 'Question', name: faq.q, acceptedAnswer: { '@type': 'Answer', text: faq.a } })),
    }} />
    <StructuredData data={{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: SITE_NAME, item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'FAST roadmaps', item: `${SITE_URL}/roadmap` },
      { '@type': 'ListItem', position: 3, name: `${program.short} roadmap`, item: url },
    ] }} />
    <a className="skip-link" href="#semester-1">Skip to semester 1</a>
    <header className="site-header"><div className={`header-inner ${styles.bar}`}>
      <Link href="/" className="brand" aria-label="FastianHub home"><span className="brand-mark"><Icon name="book" size={22} /></span><span>Fastian<span className="brand-light">Hub</span><small>THE STUDENT ARCHIVE</small></span></Link>
      <Link href="/roadmap" className="text-button">All roadmaps <Icon name="arrow" size={18} /></Link>
    </div></header>

    <main className={styles.main}>
      <header className={`${styles.intro} ${roadmap.intro}`}>
        <h1>FAST NUCES {program.short} Roadmap</h1>
        <p className={styles.lead}>All 8 semesters of the {program.abbr} study plan, with each course&apos;s code, credit hours and past papers.</p>
        <dl className={roadmap.facts}>
          <div><dt>Credit hours</dt><dd>{program.totalCredits}</dd></div>
          <div><dt>Semesters</dt><dd>8</dd></div>
          <div><dt>Campuses</dt><dd>{program.campuses.length}</dd></div>
        </dl>
        <nav className={roadmap.jump} aria-label="Semesters">
          {program.semesters.map(semester => <a key={semester.number} href={`#semester-${semester.number}`}><span>Semester {semester.number}</span><strong>{semester.credits} cr</strong></a>)}
        </nav>
      </header>

      <article className={styles.guide}>
        {program.semesters.map(semester => <section key={semester.number} id={`semester-${semester.number}`} className={roadmap.semester} aria-labelledby={`semester-${semester.number}-title`}>
          <div className={roadmap.semesterHead}>
            <h2 id={`semester-${semester.number}-title`}>Semester {semester.number}</h2>
            <span>{semester.credits} credit hours</span>
          </div>
          <div className={`${styles.tableWrap} ${roadmap.courses}`}>
            <table>
              <thead><tr><th scope="col">Course</th><th scope="col">Credit hours</th></tr></thead>
              <tbody>{semester.courses.map(course => {
                const href = coursePageFor(course);
                return <tr key={course.name}>
                  <th scope="row">{href ? <Link href={href}>{course.name}</Link> : course.name}{course.code && <small>{course.code}</small>}</th>
                  <td>{formatCredits(course)}</td>
                </tr>;
              })}</tbody>
            </table>
          </div>
        </section>)}

        {program.internshipCredits > 0 && <section aria-labelledby="internship">
          <h2 id="internship">Internship</h2>
          <p>{program.school === 'Computing'
            ? `The ${program.internshipCredits} credit hour computing internship is not tied to one semester: you can register it in any semester after the third, up to the eighth. Its grade counts in your final CGPA, but not in any semester GPA.`
            : `The study plan adds a ${program.internshipCredits} credit hour internship in the eighth semester, on top of the courses above.`}</p>
        </section>}

        {program.slug === 'bs-computer-science' && <section aria-labelledby="technopreneurship">
          <h2 id="technopreneurship">Technopreneurship specialization</h2>
          <p>BS Computer Science students can also take FAST&apos;s Technopreneurship stream: complete eight of these courses and the specialization is shown on your transcript. FAST adds courses to the list over time.</p>
          <ul className={roadmap.stream}>{technopreneurship.map(name => <li key={name}>{name}</li>)}</ul>
        </section>}

        <section aria-labelledby="questions">
          <h2 id="questions">Questions</h2>
          <FaqToggle />
          <div className={styles.faqs}>
            {faqs.map(faq => <details key={faq.q}><summary>{faq.q}<Icon name="chevron" size={16} /></summary><p>{faq.a}</p></details>)}
          </div>
        </section>

        <section aria-labelledby="gpa" className={styles.cta}>
          <h2 id="gpa">Work out your semester GPA</h2>
          <p>In the GPA calculator, tap Autofill courses and pick {program.plan} and your semester: these courses and credit hours fill in for you.</p>
          <Link href="/gpa-calculator" className="primary-button">Open the GPA calculator <Icon name="arrow" size={18} /></Link>
        </section>

        {others.length > 0 && <section aria-labelledby="related">
          <h2 id="related">Other {program.school.toLowerCase()} roadmaps</h2>
          <div className={roadmap.programs}>
            {others.map(other => <Link key={other.slug} href={`/roadmap/${other.slug}`}>
              <strong>{other.short}</strong>
              <span>{other.totalCredits} credit hours · {other.campuses.length === 6 ? 'all campuses' : other.campuses.join(', ')}</span>
              <Icon name="arrow" size={18} />
            </Link>)}
          </div>
        </section>}

        <p className={styles.sources}>Sources: FAST&apos;s <a href={STUDY_PLANS_SOURCE_URL} rel="noopener" target="_blank">Prospectus 2026 study plans</a>, the official <a href={program.officialUrl} rel="noopener" target="_blank">{program.abbr} program page</a> and <a href={PROGRAMS_SOURCE_URL} rel="noopener" target="_blank">programs by campus</a>. Last checked {ROADMAPS_CHECKED}. FastianHub is an independent student project, not affiliated with FAST-NUCES.</p>
      </article>
    </main>

    <footer className={`site-footer ${styles.footer}`}><nav aria-label="Community links"><Link href="/">Past papers</Link><Link href="/roadmap">Roadmaps</Link><Link href="/gpa-calculator">GPA calculator</Link><Link href="/fast-grading-system">Grading system</Link></nav></footer>
  </div>;
}
