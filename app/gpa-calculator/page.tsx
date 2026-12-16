import Link from 'next/link';
import GpaCalculator from '@/components/GpaCalculator';
import FaqToggle from '@/components/FaqToggle';
import Icon from '@/components/Icon';
import StructuredData from '@/components/StructuredData';
import styles from '@/components/GpaPage.module.css';
import { GRADING_SOURCE_URL, RULES_CHECKED, RULES_SOURCE_URL, STUDY_PLANS_SOURCE_URL } from '@/lib/gpa';
import { pageMetadata } from '@/lib/seo';
import { SITE_NAME, SITE_URL } from '@/lib/site-config';

const title = 'FAST NUCES GPA & CGPA Calculator (SGPA, CGPA) | FastianHub';
const description = 'Free FAST NUCES GPA & CGPA calculator. Search your courses or autofill your semester and credit hours fill in. Also works out your CGPA and the SGPA you need for a target CGPA.';
const path = '/gpa-calculator';
const url = `${SITE_URL}${path}`;

export const metadata = pageMetadata(title, description, path);

const faqs: { q: string; a: string }[] = [
  { q: 'How is GPA calculated at FAST NUCES?', a: 'Multiply each course’s grade points by its credit hours, add them up, and divide by the total credit hours. That gives your semester GPA (SGPA). Your CGPA is the same calculation over every course you have taken. Theory and lab are separate courses with their own grades, so a 3+1 course counts as a 3 credit hour course and a 1 credit hour lab.' },
  { q: 'What is the difference between SGPA and CGPA?', a: 'SGPA (semester GPA) uses only one semester’s courses. CGPA (cumulative GPA) uses every course you have taken so far, weighted by credit hours, so one strong or weak semester moves it less as your credit hours grow.' },
  { q: 'How does repeating a course change my CGPA at FAST?', a: 'Only your most recent attempt counts, even if it is lower than the first one. The old attempt’s grade points and credit hours come out of your CGPA. To see the effect, take the old attempt out of your previous CGPA and credit hours before entering them.' },
  { q: 'What SGPA do I need to raise my CGPA?', a: 'Required SGPA = (target CGPA × total credit hours after next semester − current CGPA × completed credit hours) ÷ next semester’s credit hours. For example, going from a 3.20 CGPA over 67 credit hours to 3.30 with 17 credit hours next semester needs (3.30 × 84 − 3.20 × 67) ÷ 17 = 3.69. Use “Plan next semester” in the CGPA tab to work it out.' },
  { q: 'How many credit hours is a semester at FAST?', a: 'Most FAST undergraduate semesters are 15 to 19 credit hours; across the 2026 study plans they range from 14 to 20. A BS Computer Science degree is 133 credit hours plus a 1 credit hour internship. “Autofill courses” in the calculator fills in your program’s courses and credit hours for any semester.' },
  { q: 'How do I convert my FAST CGPA to a percentage?', a: 'FAST does not publish an official conversion, and transcripts show only GPA. Most forms accept the simple proportional estimate: percentage = CGPA ÷ 4 × 100, so a 3.20 CGPA is about 80%. If an employer or university needs an official equivalence, ask which formula they use.' },
  { q: 'Does the internship count in my semester GPA?', a: 'No. According to FAST’s study plans, internship credit hours and grade are used in the CGPA of the completed degree, but not in semester GPA or merit position.' },
];

export default function GpaCalculatorPage() {
  return <div className={`app-shell ${styles.page}`}>
    <StructuredData data={{
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      '@id': `${url}#app`,
      name: 'FAST NUCES GPA & CGPA Calculator',
      url,
      description,
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'Any',
      featureList: [
        'SGPA calculator with FAST course search and credit hours',
        'Autofill courses from FAST 2026 study plans for 12 programs',
        'CGPA calculator from previous CGPA and credit hours',
        'Target CGPA planner for next semester',
      ],
      dateModified: '2026-12-13',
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
      { '@type': 'ListItem', position: 1, name: 'FastianHub', item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'GPA Calculator', item: url },
    ] }} />
    <a className="skip-link" href="#calculator">Skip to the calculator</a>
    <header className="site-header"><div className={`header-inner ${styles.bar}`}>
      <Link href="/" className="brand" aria-label="FastianHub home"><span className="brand-mark"><Icon name="book" size={22} /></span><span>Fastian<span className="brand-light">Hub</span><small>THE STUDENT ARCHIVE</small></span></Link>
      <Link href="/" className="text-button">Past papers <Icon name="arrow" size={18} /></Link>
    </div></header>

    <main className={styles.main}>
      <div className={styles.firstView}>
        <header className={styles.intro}>
          <h1>FAST NUCES <span className={styles.keep}>GPA &amp; CGPA Calculator</span></h1>
          <p className={styles.lead}>Pick your courses and grades to see your GPA.</p>
        </header>

        <div id="calculator" className={styles.calcWrap}><GpaCalculator /></div>
        <a className={styles.more} href="#formula">How it works <Icon name="arrow" size={17} /></a>
      </div>

      <article className={styles.guide}>
        <section aria-labelledby="formula">
          <h2 id="formula">How FAST calculates SGPA and CGPA</h2>
          <p className={styles.formula}>GPA = sum of (grade points × credit hours) ÷ total credit hours</p>
          <p><strong>SGPA</strong> uses one semester&apos;s courses. <strong>CGPA</strong> uses every course you have taken so far. Theory and lab are graded separately: Programming Fundamentals is a 3 credit hour course, and its lab is a separate 1 credit hour course.</p>
          <p>Grade points for each letter grade, and how teachers turn your marks into a grade, are on the <Link href="/fast-grading-system">FAST grading system</Link> page.</p>
          <h3>Example: BS Computer Science, Semester 1</h3>
          <div className={styles.tableWrap}>
            <table>
              <thead><tr><th scope="col">Course</th><th scope="col">Credit hours</th><th scope="col">Grade</th><th scope="col">Points × credits</th></tr></thead>
              <tbody>
                {([['Calculus and Analytical Geometry', 3, 'A-', '11.01'], ['Introduction to ICT (lab)', 1, 'A', '4.00'], ['Programming Fundamentals', 3, 'B+', '9.99'], ['Programming Fundamentals Lab', 1, 'A', '4.00'], ['Functional English', 2, 'B', '6.00'], ['Functional English Lab', 1, 'A-', '3.67'], ['Ideology and Constitution of Pakistan', 2, 'A', '8.00'], ['Islamic Studies/Ethics', 2, 'B+', '6.66']] as const)
                  .map(([course, credits, grade, points]) => <tr key={course}><th scope="row">{course}</th><td>{credits}</td><td>{grade}</td><td>{points}</td></tr>)}
              </tbody>
              <tfoot><tr><th scope="row">Total</th><td>15</td><td></td><td>53.33</td></tr></tfoot>
            </table>
          </div>
          <p>SGPA = 53.33 ÷ 15 = <strong>3.56</strong>. With a previous CGPA of 3.10 over 52 credit hours, the new CGPA is (3.10 × 52 + 53.33) ÷ 67 = <strong>3.20</strong>.</p>
        </section>

        <section aria-labelledby="questions" className={styles.foldAlways}>
          <h2 id="questions">Questions</h2>
          <FaqToggle />
          <div className={styles.faqs}>
            {faqs.map(faq => <details key={faq.q}><summary>{faq.q}<Icon name="chevron" size={16} /></summary><p>{faq.a}</p></details>)}
          </div>
        </section>

        <section aria-labelledby="improve" className={styles.cta}>
          <h2 id="improve">Raise your next GPA</h2>
          <p>Practise with real past papers for your courses: sessionals, finals and quizzes from Islamabad, Karachi, Lahore and CFD.</p>
          <Link href="/" className="primary-button">Browse FAST past papers <Icon name="arrow" size={18} /></Link>
        </section>

        <p className={styles.sources}>Sources: <a href={GRADING_SOURCE_URL} rel="noopener" target="_blank">FAST academic grading</a>, <a href={RULES_SOURCE_URL} rel="noopener" target="_blank">Academic Rules and Regulations</a> and the <a href={STUDY_PLANS_SOURCE_URL} rel="noopener" target="_blank">Prospectus 2026 study plans</a>. Last checked {RULES_CHECKED}. FastianHub is an independent student project, not affiliated with FAST-NUCES. Your official GPA is the one on Flex.</p>
      </article>
    </main>

    <footer className={`site-footer ${styles.footer}`}><nav aria-label="Community links"><Link href="/">Past papers</Link><Link href="/fast-grading-system">Grading system</Link><Link href="/credits">Credits</Link><Link href="/motivation">Our motivation</Link></nav></footer>
  </div>;
}
