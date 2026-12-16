import Link from 'next/link';
import GradeFinder from '@/components/GradeFinder';
import FaqToggle from '@/components/FaqToggle';
import Icon from '@/components/Icon';
import StructuredData from '@/components/StructuredData';
import styles from '@/components/GpaPage.module.css';
import grading from '@/components/GradingPage.module.css';
import { GRADING_SOURCE_URL, gradeTable, RULES_CHECKED, RULES_SOURCE_URL } from '@/lib/gpa';
import { absoluteCutoffs, exampleGrades, policyExamples, ranges } from '@/lib/grading';
import { pageMetadata } from '@/lib/seo';
import { SITE_NAME, SITE_URL } from '@/lib/site-config';

const title = 'FAST NUCES Grading System: Scale, Relative Grading & MCA | FastianHub';
const description = 'FAST NUCES grading system: grade points, absolute and relative grading, how MCA sets your grade, passing marks and Dean’s List. Find your grade from your marks.';
const path = '/fast-grading-system';
const url = `${SITE_URL}${path}`;

export const metadata = pageMetadata(title, description, path);

const faqs: { q: string; a: string }[] = [
  { q: 'What is the grading system at FAST NUCES?', a: 'FAST uses letter grades from A+ to F on a 4.00 scale: A+ and A are 4.00, A- 3.67, B+ 3.33, B 3.00, B- 2.67, C+ 2.33, C 2.00, C- 1.67, D+ 1.33, D 1.00, and F and FA are 0.00. Each teacher grades a course with either the absolute or the relative scheme and states which one in the course outline.' },
  { q: 'Does FAST NUCES use relative grading?', a: 'Yes, in many courses. Under FAST’s grading policy, every undergraduate course uses either absolute or relative grading, and the teacher states the scheme in the course outline. In relative grading your grade depends on the class’s Modified Class Average (MCA).' },
  { q: 'What is MCA at FAST?', a: 'MCA is the Modified Class Average: the class average of total marks after outliers are removed using the interquartile range (IQR) method. Flex shows both the class average and the MCA. In relative grading, a student at the MCA gets C+ if the MCA is below 50%, B- if it is 50% to 64%, and B if it is 65% or more.' },
  { q: 'How does relative grading work at FAST?', a: 'The MCA is rounded to a whole number and becomes the middle of the grade given at the MCA. Every other grade is 5 percentage points wide above and below it. For example, with an MCA of 59, B- covers 57 to 61, B covers 62 to 66 and C+ covers 52 to 56. Standard deviation is not used.' },
  { q: 'What are the passing marks at FAST NUCES?', a: '50% total marks always guarantees a passing grade, in both schemes. In absolute grading 50% is exactly the pass mark (D). In relative grading, a low class average can let you pass with less than 50%, but passing below 30% needs approval from the Head of Department.' },
  { q: 'What marks do you need for an A at FAST?', a: 'In absolute grading, 86% to 89% is an A and 90% or more is an A+. In relative grading it depends on the MCA, but 90% always guarantees at least an A, and an A below 65% needs approval from the Head of Department.' },
  { q: 'What is the attendance requirement at FAST?', a: 'Undergraduate students need at least 80% attendance in each course (75% for graduate programs). Below that, you cannot sit the final exam and get an FA grade, which counts as 0.00 like an F.' },
  { q: 'What is the difference between F and FA at FAST?', a: 'Both are fail grades worth 0.00 grade points. F means you did not earn enough marks; FA means you failed because of attendance shortage. A failed course must be repeated.' },
  { q: 'How do W and I grades work?', a: 'W (withdrawn) and I (incomplete) are not used in GPA. A withdrawal must be approved by the Head of Department before the last day of classes, and is not allowed in the first semester. An I grade is replaced by your earned grade, and becomes an F if not cleared by the end of the next semester.' },
  { q: 'What CGPA is needed to avoid academic warning at FAST?', a: 'At least 2.00 for BS and BBA, 2.50 for MS and MBA, and 3.00 for PhD. Each semester your CGPA stays below the minimum adds one to your warning count. At three warnings your admission is closed. Getting back to the minimum resets the count to zero.' },
  { q: 'What GPA gets you on the Dean’s List at FAST?', a: 'An SGPA of 3.50 to 3.99 puts you on the Dean’s List of Honours, and a 4.00 SGPA puts you on the Rector’s List. You must have taken the regular course load from your study plan that semester.' },
];

export default function GradingSystemPage() {
  const absolute = ranges(absoluteCutoffs);
  return <div className={`app-shell ${styles.page}`}>
    <StructuredData data={{
      '@context': 'https://schema.org',
      '@type': 'Article',
      '@id': `${url}#article`,
      headline: 'FAST NUCES Grading System',
      description,
      url,
      inLanguage: 'en',
      dateModified: '2026-12-13',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      author: { '@type': 'Organization', name: SITE_NAME, url: `${SITE_URL}/` },
      publisher: { '@type': 'Organization', name: SITE_NAME, url: `${SITE_URL}/` },
    }} />
    <StructuredData data={{
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map(faq => ({ '@type': 'Question', name: faq.q, acceptedAnswer: { '@type': 'Answer', text: faq.a } })),
    }} />
    <StructuredData data={{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'FastianHub', item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'FAST Grading System', item: url },
    ] }} />
    <a className="skip-link" href="#grade-finder">Skip to the grade finder</a>
    <header className="site-header"><div className={`header-inner ${styles.bar}`}>
      <Link href="/" className="brand" aria-label="FastianHub home"><span className="brand-mark"><Icon name="book" size={22} /></span><span>Fastian<span className="brand-light">Hub</span><small>THE STUDENT ARCHIVE</small></span></Link>
      <Link href="/gpa-calculator" className="text-button">GPA calculator <Icon name="arrow" size={18} /></Link>
    </div></header>

    <main className={styles.main}>
      <div className={`${styles.firstView} ${grading.top}`}>
        <header className={styles.intro}>
          <h1>FAST NUCES Grading System</h1>
          <p className={styles.lead}><span className={grading.leadLong}>Grade points, absolute and relative grading, and how the class MCA sets your grade. Enter your marks to find your grade.</span><span className={grading.leadShort}>Enter your marks to find your FAST grade.</span></p>
        </header>
        <div id="grade-finder" className={grading.finder}><GradeFinder /></div>
        <a className={`${styles.more} ${grading.schemeLink}`} href="#scale">Grading scheme <Icon name="arrow" size={17} /></a>
      </div>

      <article className={styles.guide}>
        <section aria-labelledby="scale">
          <h2 id="scale">FAST grading scale and grade points</h2>
          <p>Every course gets a letter grade worth a fixed number of grade points on a 4.00 scale. Your SGPA and CGPA are the credit-hour-weighted averages of these points.</p>
          <div className={`${styles.tableWrap} ${grading.fit} ${grading.scale}`}>
            <table>
              <thead><tr><th scope="col">Grade</th><th scope="col">Grade points</th><th scope="col">Meaning</th></tr></thead>
              <tbody>{gradeTable.map(row => <tr key={row.grade}><th scope="row">{row.grade}</th><td>{row.points}</td><td>{row.meaning}</td></tr>)}</tbody>
            </table>
          </div>
          <p>CR (credit) is also not counted in GPA. To turn your grades into an SGPA or CGPA, use the <Link href="/gpa-calculator">FAST GPA calculator</Link>.</p>
        </section>

        <section aria-labelledby="schemes">
          <h2 id="schemes">Absolute vs relative grading at FAST</h2>
          <p>Under FAST&apos;s grading policy, every undergraduate course uses <strong>either</strong> the absolute <strong>or</strong> the relative grading scheme. Your teacher states which one in the course outline. In both, your total percentage is rounded to the nearest whole number before a grade is given, so 81.5% counts as 82%.</p>
          <p>Course marks usually come 50% from semester work (sessionals, quizzes, assignments) and 50% from the final exam, as set in the course outline.</p>
        </section>

        <section aria-labelledby="absolute">
          <h2 id="absolute">Absolute grading: marks to grade</h2>
          <p>In absolute grading, your grade depends only on your own marks. The class average does not matter.</p>
          <div className={`${styles.tableWrap} ${grading.fit} ${grading.scale} ${grading.marks}`}>
            <table>
              <thead><tr><th scope="col">Grade</th><th scope="col">Total marks</th><th scope="col">Grade points</th></tr></thead>
              <tbody>{absolute.map(row => <tr key={row.grade}><th scope="row">{row.grade}</th><td>{row.range}</td><td>{gradeTable.find(grade => grade.grade === row.grade)?.points}</td></tr>)}</tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="relative">
          <h2 id="relative">Relative grading and MCA</h2>
          <p>In relative grading, your grade depends on how the class did. FAST uses the <strong>Modified Class Average (MCA)</strong>: the class average after removing outliers with the interquartile range (IQR) method. Flex shows both the class average and the MCA for each course.</p>
          <ol className={grading.list}>
            <li><strong>The grade at the MCA:</strong> C+ if the MCA is below 50%, B- if it is 50% to 64%, and B if it is 65% or more.</li>
            <li><strong>The MCA is the middle of that grade.</strong> It is rounded to a whole number, and the grade covers 2 points either side. With an MCA of 59, B- covers 57–61%.</li>
            <li><strong>Every other grade is 5 points wide</strong>, stepping up and down from there: B is 62–66%, C+ is 52–56%, and so on. F and A+ are open-ended.</li>
            <li><strong>Built-in protections:</strong> 50% always passes and 90% always gets at least an A. Passing a student below 30%, or giving an A below 65%, needs the Head of Department&apos;s approval.</li>
            <li><strong>No standard deviation</strong> is used, because marks are almost never bell-shaped.</li>
          </ol>
          <h3>Starting marks for each grade (FAST&apos;s policy examples)</h3>
          <div className={`${styles.tableWrap} ${grading.wide}`}>
            <table>
              <thead><tr><th scope="col">MCA</th>{exampleGrades.map(grade => <th scope="col" key={grade}>{grade}</th>)}</tr></thead>
              <tbody>{policyExamples.map(example => <tr key={example.mca}><th scope="row">{example.mca}%</th>{example.starts.map((start, index) => <td key={exampleGrades[index]}>{start ?? '–'}</td>)}</tr>)}</tbody>
            </table>
          </div>
          <p>Each number is the lowest total percentage for that grade; anything below the D (or lowest listed grade) is an F. Use the <a href="#grade-finder">grade finder</a> above for any other MCA.</p>
        </section>

        <section aria-labelledby="passing">
          <h2 id="passing">Passing marks and fail grades</h2>
          <ul className={grading.list}>
            <li><strong>D (1.00) is the lowest passing grade.</strong> 50% total marks always passes; under relative grading you can pass with less when the MCA is low.</li>
            <li><strong>F</strong> is a fail on marks, and <strong>FA</strong> is a fail because of attendance shortage. Both count as 0.00, and a failed course must be repeated.</li>
            <li><strong>Attendance:</strong> undergraduates need at least 80% attendance in every course (75% for graduate programs), or they cannot sit the final exam.</li>
            <li><strong>Repeating:</strong> you can also repeat a passed course to improve it. Only the most recent attempt counts in your CGPA, even if it is lower, and a repeat count appears on your transcript.</li>
            <li><strong>W and I:</strong> a withdrawal (W) needs HOD approval before the last day of classes and is not allowed in your first semester. An incomplete (I) becomes an F if not cleared by the end of the next semester.</li>
          </ul>
        </section>

        <section aria-labelledby="standing">
          <h2 id="standing">Academic warning, Dean&apos;s List and honours</h2>
          <ul className={grading.list}>
            <li><strong>Academic warning:</strong> issued when your CGPA is below 2.00 (BS and BBA), 2.50 (MS and MBA) or 3.00 (PhD). Each such semester adds one to your warning count; at three, admission is closed. Getting back to the minimum resets it to zero.</li>
            <li><strong>Dean&apos;s List of Honours:</strong> an SGPA of 3.50 to 3.99, with the regular course load.</li>
            <li><strong>Rector&apos;s List:</strong> an SGPA of 4.00, with the regular course load.</li>
            <li><strong>Degree honours:</strong> Cum Laude for a final CGPA of 3.60–3.74, Magna Cum Laude for 3.75–3.89 and Summa Cum Laude for 3.90–4.00.</li>
          </ul>
        </section>

        <section aria-labelledby="questions">
          <h2 id="questions">Questions</h2>
          <FaqToggle />
          <div className={styles.faqs}>
            {faqs.map(faq => <details key={faq.q}><summary>{faq.q}<Icon name="chevron" size={16} /></summary><p>{faq.a}</p></details>)}
          </div>
        </section>

        <section aria-labelledby="next" className={styles.cta}>
          <h2 id="next">Work out your GPA</h2>
          <p>Add your courses and pick your grades to see your SGPA and CGPA. Credit hours fill in automatically.</p>
          <Link href="/gpa-calculator" className="primary-button">Open the GPA calculator <Icon name="arrow" size={18} /></Link>
        </section>

        <p className={styles.sources}>Sources: FAST-NUCES Grading Policy (in effect since Spring 2020), <a href={GRADING_SOURCE_URL} rel="noopener" target="_blank">FAST academic grading</a> and <a href={RULES_SOURCE_URL} rel="noopener" target="_blank">Academic Rules and Regulations</a>. Last checked {RULES_CHECKED}. FastianHub is an independent student project, not affiliated with FAST-NUCES. Your course outline and Flex have the final word on your grade.</p>
      </article>
    </main>

    <footer className={`site-footer ${styles.footer}`}><nav aria-label="Community links"><Link href="/">Past papers</Link><Link href="/gpa-calculator">GPA calculator</Link><Link href="/credits">Credits</Link><Link href="/motivation">Our motivation</Link></nav></footer>
  </div>;
}
