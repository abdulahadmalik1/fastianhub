'use client';

import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import CourseCard from './CourseCard';
import CourseDetailsSheet from './CourseDetailsSheet';
import Icon from './Icon';
import FilterSelect from './FilterSelect';
import UserCount from './UserCount';
import DashboardLink from './DashboardLink';
import { CampusId, CourseGroup, CampusMetadata, toCourseSlug } from '@/lib/papers';
import { buildCourseGroups, type CourseSummary } from '@/lib/course-groups';
import { loadCampusArchive } from '@/lib/archive-client';
import { whenIdle } from '@/lib/when-idle';
import { campusOptions, campusPreferenceKey, parseCampusPreference, saveCampusPreference, type SupportedCampusId } from '@/lib/campuses';
import navigationStyles from './ArchiveNavigation.module.css';

const courseKey = (course: CourseGroup) => `${course.semesterNum}:${course.course}`;

export default function PastPapersView({ initialCampus, summaries, archiveVersion }: {
  initialCampus?: SupportedCampusId; summaries: Record<SupportedCampusId, CourseSummary[]>; archiveVersion: string;
}) {
  const router = useRouter();
  const [selectedCampus, setActiveCampus] = useState<SupportedCampusId | undefined>(initialCampus);
  const activeCampus = selectedCampus ?? 'islamabad';
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [view, setView] = useState<'browse' | 'saved'>('browse');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [archives, setArchives] = useState<Partial<Record<CampusId, CampusMetadata>>>({});
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [announcement, setAnnouncement] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialCampus) return;
    // Migrate preferences saved before the homepage could read a campus cookie.
    let saved: SupportedCampusId | undefined;
    try {
      saved = parseCampusPreference(localStorage.getItem(campusPreferenceKey) || localStorage.getItem('fastiflex_past_papers_campus'));
    } catch { /* Default to Islamabad when storage is unavailable. */ }
    if (saved) saveCampusPreference(saved);
    queueMicrotask(() => setActiveCampus(current => current ?? saved ?? 'islamabad'));
  }, [initialCampus]);

  useEffect(() => {
    // A malformed bookmark list must never reset the campus.
    let frame: number | undefined;
    try {
      const savedBookmarks = JSON.parse(localStorage.getItem('fastianhub_bookmarked_courses') || localStorage.getItem('fastiflex_bookmarked_courses') || '[]');
      if (Array.isArray(savedBookmarks)) {
        frame = requestAnimationFrame(() => setBookmarks(savedBookmarks.filter(value => typeof value === 'string')));
      }
    } catch { /* Browsing remains available without local storage. */ }
    return () => { if (frame !== undefined) cancelAnimationFrame(frame); };
  }, []);

  // Cards render from summaries right away; each campus's file lists load in
  // the background (and immediately when search or a course needs them).
  const archive = archives[activeCampus];
  const filesReady = !!archive;
  const allCourses = useMemo<CourseGroup[]>(() => archive
    ? buildCourseGroups(archive, activeCampus)
    : summaries[activeCampus].map(course => ({ ...course, files: [] })), [archive, activeCampus, summaries]);
  const selectedCourse = selectedKey && filesReady ? allCourses.find(course => courseKey(course) === selectedKey) ?? null : null;

  const requestFiles = useCallback(() => {
    if (archives[activeCampus]) return;
    const campus = activeCampus;
    loadCampusArchive(campus, archiveVersion)
      .then(data => setArchives(current => current[campus] ? current : { ...current, [campus]: data }))
      .catch(() => { /* Cards keep working; the next search or course tap retries. */ });
  }, [archives, activeCampus, archiveVersion]);

  useEffect(() => whenIdle(requestFiles), [requestFiles]);
  useEffect(() => {
    if (searchQuery.trim() || selectedKey) requestFiles();
  }, [searchQuery, selectedKey, requestFiles]);

  const isSaved = (name: string) => bookmarks.includes(name) || bookmarks.includes(`${activeCampus}:${name}`);
  const savedCount = allCourses.filter(course => isSaved(course.course)).length;
  const filteredCourses = allCourses.filter(course => {
    if (view === 'saved' && !isSaved(course.course)) return false;
    if (selectedFilter !== 'all' && String(course.semesterNum) !== selectedFilter) return false;
    const query = searchQuery.trim().toLowerCase();
    const acronym = course.course.replace(/\([^)]*\)/g, '').split(/\s+/).filter(word => !['and', 'of', '&'].includes(word.toLowerCase())).map(word => word[0]).join('').toLowerCase();
    return !query || course.course.toLowerCase().includes(query) || acronym === query || course.files.some(file => `${file.title} ${file.fileName}`.toLowerCase().includes(query));
  });
  const semesterOptions = [{ value: 'all', label: 'All semesters' }, ...Array.from({ length: 8 }, (_, i) => ({ value: String(i + 1), label: `Semester ${i + 1}` })), ...(allCourses.some(course => course.semesterNum === 'outlines') ? [{ value: 'outlines', label: 'Outlines' }] : [])];
  const toggleBookmark = (name: string) => {
    const alreadySaved = isSaved(name);
    const next = alreadySaved ? bookmarks.filter(value => value !== name && value !== `${activeCampus}:${name}`) : [...bookmarks, `${activeCampus}:${name}`];
    setBookmarks(next);
    setAnnouncement(`${name} ${alreadySaved ? 'removed from saved courses' : 'saved'}.`);
    try { localStorage.setItem('fastianhub_bookmarked_courses', JSON.stringify(next)); } catch { /* Keep this session's bookmarks. */ }
  };
  const switchView = (next: 'browse' | 'saved') => {
    setView(next); setSearchQuery(''); setSelectedFilter('all');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  const resetFilters = () => { setSearchQuery(''); setSelectedFilter('all'); };
  const handleCampusChange = (campus: CampusId) => {
    const target = campusOptions.find(opt => opt.id === campus);
    if (!target) return;
    setActiveCampus(target.id);
    resetFilters();
    setSelectedKey(null);
    saveCampusPreference(target.id);
    router.push(`/campus/${target.slug}`, { scroll: false });
  };

  const openCourse = (course: CourseGroup) => {
    setSelectedKey(courseKey(course));
    if (typeof window !== 'undefined') {
      const slug = toCourseSlug(course.course);
      const url = new URL(window.location.href);
      url.searchParams.set('course', slug);
      window.history.pushState({ course: slug }, '', `${url.pathname}?${url.searchParams.toString()}`);
    }
  };

  const closeCourse = () => {
    setSelectedKey(null);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (url.searchParams.has('course')) {
        url.searchParams.delete('course');
        const nextUrl = url.searchParams.toString() ? `${url.pathname}?${url.searchParams.toString()}` : url.pathname;
        window.history.pushState({}, '', nextUrl);
      }
    }
  };

  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const courseSlug = params.get('course');
      if (!courseSlug) {
        setSelectedKey(null);
      } else {
        const normalized = courseSlug.toLowerCase().trim();
        const match = allCourses.find(c => toCourseSlug(c.course) === normalized || c.course.toLowerCase().trim() === normalized);
        if (match) setSelectedKey(courseKey(match));
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [allCourses]);

  useEffect(() => {
    let frame: number | undefined;
    try {
      const params = new URLSearchParams(window.location.search);
      const courseSlug = params.get('course');
      if (courseSlug) {
        const normalized = courseSlug.toLowerCase().trim();
        const match = allCourses.find(c => toCourseSlug(c.course) === normalized || c.course.toLowerCase().trim() === normalized);
        if (match) {
          const key = courseKey(match);
          frame = requestAnimationFrame(() => setSelectedKey(key));
        }
      }
    } catch { /* Deep linking is client-only */ }
    return () => { if (frame !== undefined) cancelAnimationFrame(frame); };
  }, [allCourses]);
  const navigation = (mobile = false) => <>
    <button className={view === 'saved' ? 'nav-item active' : 'nav-item'} aria-current={view === 'saved' ? 'page' : undefined} onClick={() => switchView('saved')}>
      <Icon name="bookmark" size={18} filled={mobile && view === 'saved'} />
      {mobile ? 'Saved' : 'Saved courses'}
      {savedCount > 0 && <span className="nav-count">{savedCount}</span>}
    </button>
    <DashboardLink mobile={mobile} />
    <Link href="/qa" className="nav-item">{mobile && <Icon name="message" size={18} />}Q&amp;A</Link>
  </>;

  return <div className="app-shell">
    <a className="skip-link" href="#browse">Skip to courses</a>
    <header className="site-header"><div className="container header-inner">
      <Link href="/" className="brand" aria-label="FastianHub home"><span className="brand-mark"><Icon name="book" size={22} /></span><span>Fastian<span className="brand-light">Hub</span><small>THE STUDENT ARCHIVE</small></span></Link>
      <nav className="desktop-nav" aria-label="Main navigation">{navigation()}</nav>
    </div></header>
    <main className="container" id="browse">
      <section className="hero" aria-labelledby="page-title">
        <div><h1 id="page-title">{view === 'saved' ? <>Your courses.<br /><em>Right here.</em></> : <>Less searching.<br /><em>More studying.</em></>}</h1></div>
        <div className="hero-aside"><UserCount /></div>
      </section>
      <section className="browse-controls" aria-label="Find courses">
        <div className="search-filter-row">
          <div className="search-wrap"><Icon name="search" size={22} /><input ref={searchRef} id="past-papers-search-input" type="search" className="search-input" value={searchQuery} onChange={event => setSearchQuery(event.target.value)} placeholder="Search a course or paper…" aria-label="Search courses and papers" />{searchQuery && <button className="icon-btn" onClick={() => { setSearchQuery(''); searchRef.current?.focus(); }} aria-label="Clear search"><Icon name="close" size={18} /></button>}</div>
          <div className="select-filters">
            <label className="select-field campus-field"><span>Campus</span><FilterSelect aria-label="Campus" value={activeCampus} onChange={event => handleCampusChange(event.target.value as CampusId)}>{campusOptions.map(campus => <option value={campus.id} key={campus.id}>{campus.name}</option>)}</FilterSelect></label>
            <label className="select-field mobile-semester"><span>Semester</span><FilterSelect aria-label="Semester" value={selectedFilter} onChange={event => setSelectedFilter(event.target.value)}>{semesterOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</FilterSelect></label>
          </div>
        </div>
        <div className="archive-actions">
          <div className="semester-filters" role="group" aria-label="Semester filter">{semesterOptions.map(option => <button key={option.value} className={`filter-chip${selectedFilter === option.value ? ' active' : ''}`} aria-pressed={selectedFilter === option.value} onClick={() => setSelectedFilter(option.value)}>{option.value === 'all' ? 'All' : option.label.replace('Semester', 'Sem')}</button>)}</div>
          {(view === 'saved' || searchQuery || selectedFilter !== 'all') && <div className="courses-toolbar">
            {(searchQuery || selectedFilter !== 'all') && <button className="text-button" onClick={resetFilters}>Clear filters</button>}
            {view === 'saved' && <button className="text-button back-to-courses" onClick={() => switchView('browse')}>
              <Icon name="arrow" size={16} /> Back to all courses
            </button>}
          </div>}
        </div>
      </section>
      <section className="courses-section" aria-labelledby="courses-title">
        <h2 id="courses-title" className="sr-only">{view === 'saved' ? 'Saved courses' : selectedFilter === 'all' ? 'Explore courses' : selectedFilter === 'outlines' ? 'Course outlines' : `Semester ${selectedFilter}`}</h2>
        <p className="sr-only" aria-live="polite">{filteredCourses.length} {filteredCourses.length === 1 ? 'course' : 'courses'}{searchQuery ? ` matching “${searchQuery}”` : ''}</p>
        {filteredCourses.length ? <div className="course-grid">{filteredCourses.map(course => <CourseCard key={`${course.semesterNum}:${course.course}`} course={course} isBookmarked={isSaved(course.course)} onOpen={openCourse} onToggleBookmark={toggleBookmark} />)}</div> : searchQuery.trim() && !filesReady ? null : <div className="empty-state"><span className="empty-icon"><Icon name={view === 'saved' ? 'bookmark' : 'search'} size={28} /></span><h3>{view === 'saved' && !savedCount ? 'Keep your courses close.' : 'No courses found.'}</h3><p>{view === 'saved' && !savedCount ? 'Tap Save on a course to find it here next time.' : 'Try another course name, semester, or campus.'}</p><button className="primary-button" onClick={() => { resetFilters(); if (view === 'saved') setView('browse'); }}>{view === 'saved' ? 'Browse courses' : 'Clear filters'}</button></div>}
      </section>
    </main>
    <footer className="container site-footer"><nav aria-label="Community links"><Link href="/credits">Credits</Link><Link href="/motivation">Our motivation</Link></nav></footer>
    <nav className={`mobile-nav ${navigationStyles.withQuestions}`} aria-label="Main navigation">{navigation(true)}</nav>
    <span className="sr-only" role="status">{announcement}</span>
    {selectedCourse && <CourseDetailsSheet key={`${selectedCourse.campus}:${selectedCourse.course}`} course={selectedCourse} campusShortName={campusOptions.find(campus => campus.id === activeCampus)?.name || activeCampus} activeCampus={activeCampus} isBookmarked={isSaved(selectedCourse.course)} onClose={closeCourse} onToggleBookmark={toggleBookmark} />}
  </div>;
}
