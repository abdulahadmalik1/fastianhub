import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import CoursePapers from '@/components/CoursePapers';
import Icon from '@/components/Icon';
import StructuredData from '@/components/StructuredData';
import styles from '@/components/CoursePage.module.css';
import { courseDisplayName, getCourse, getCourses, relatedCourses, type CoursePage } from '@/lib/courses';
import { courseDescription, courseTitle, isOutlineOnly } from '@/lib/course-seo';
import { collectionSchema, pageMetadata } from '@/lib/seo';
import { SITE_URL } from '@/lib/site-config';

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getCourses().map(course => ({ slug: course.slug }));
}

const shortNames: Record<string, string> = { islamabad: 'Islamabad', karachi: 'Karachi', lahore: 'Lahore', cfd: 'CFD' };

function getPageDetails(slug: string) {
  const course = getCourse(slug);
  if (!course) notFound();
  return { course, display: courseDisplayName(course), outlineOnly: isOutlineOnly(course), path: `/courses/${course.slug}`, title: courseTitle(course), meta: courseDescription(course) };
}

// Names the course itself, so Google ties "OOP", "CS1004" and the full name
// to one subject. Course rich results are retired; this only describes the page.
function courseSchema(course: CoursePage, title: string, meta: string, path: string) {
  const names = course.abbr.split(' / ').filter(Boolean);
  return {
    ...collectionSchema(title, meta, path),
    about: {
      '@type': 'Course',
      name: course.name,
      ...(names.length ? { alternateName: names } : {}),
      ...(course.code ? { courseCode: course.code } : {}),
      provider: { '@type': 'CollegeOrUniversity', name: 'National University of Computer and Emerging Sciences', alternateName: 'FAST NUCES', sameAs: 'https://www.nu.edu.pk/' },
    },
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { course, title, meta, path } = getPageDetails((await params).slug);
  const metadata = pageMetadata(title, meta, path);
  return course.indexable ? metadata : { ...metadata, robots: { index: false, follow: true } };
}

export default async function CourseRoute({ params }: Props) {
  const { course, display, title, meta, path, outlineOnly } = getPageDetails((await params).slug);
  const related = relatedCourses(course);
  const url = `${SITE_URL}${path}`;

  return <div className={`app-shell ${styles.page}`}>
    <StructuredData data={courseSchema(course, title, meta, path)} />
    <StructuredData data={{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'FAST NUCES past papers', item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: display, item: url },
    ] }} />
    <header className="site-header"><div className={`header-inner ${styles.bar}`}>
      <Link href="/" className="brand" aria-label="FastianHub home"><span className="brand-mark"><Icon name="book" size={22} /></span><span>Fastian<span className="brand-light">Hub</span><small>THE STUDENT ARCHIVE</small></span></Link>
      <Link href="/" className="text-button"><Icon name="arrow" size={16} /> All courses</Link>
    </div></header>
    <main className={styles.main}>
      <div className={styles.sheet}>
        <header className={styles.intro}>
          <p className="eyebrow">{[course.semester && `Semester ${course.semester}`, course.code, outlineOnly ? 'Course outlines' : 'Past papers'].filter(Boolean).join(' · ')}</p>
          <h1 id="course-title">{display}{!outlineOnly && <span className="sr-only"> past papers</span>}</h1>
        </header>
        <CoursePapers key={course.slug} slug={course.slug} papers={course.papers} campuses={course.campuses} shortNames={shortNames} />
      </div>
      {related.length > 0 && <details className={styles.related}>
        <summary>More from Semester {course.semester}<Icon name="chevron" size={16} /></summary>
        <nav aria-label="Related courses">{related.map(other =>
          <Link key={other.slug} href={`/courses/${other.slug}`}>{courseDisplayName(other)}<Icon name="chevron" size={16} /></Link>
        )}</nav>
      </details>}
    </main>
    <footer className={`site-footer ${styles.footer}`}><nav aria-label="Community links"><Link href="/credits">Credits</Link><Link href="/motivation">Our motivation</Link></nav></footer>
  </div>;
}
