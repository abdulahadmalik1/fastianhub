'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { CourseCampus, CoursePaper } from '@/lib/courses';
import { takeCourseCampus } from '@/lib/course-campus';
import Icon from './Icon';
import FilterSelect from './FilterSelect';
import styles from './CoursePage.module.css';

const typeOptions: Array<{ value: string; label: string; match: (paper: CoursePaper) => boolean }> = [
  { value: 'all', label: 'All types', match: () => true },
  { value: 'exams', label: 'Exams only', match: paper => paper.category === 'final' || paper.category === 'sessional' || paper.category === 'quiz' },
  { value: 'final', label: 'Finals', match: paper => paper.category === 'final' },
  { value: 'sessional', label: 'Sessionals', match: paper => paper.category === 'sessional' },
  { value: 'quiz', label: 'Quizzes', match: paper => paper.category === 'quiz' },
  { value: 'assignment', label: 'Assignments', match: paper => paper.category === 'assignment' },
  { value: 'lab', label: 'Labs', match: paper => paper.category === 'lab' },
  { value: 'outline', label: 'Outlines', match: paper => paper.category === 'outline' },
  { value: 'other', label: 'Notes & other', match: paper => ['project', 'book_notes', 'additional'].includes(paper.category) },
];

export default function CoursePapers({ slug, papers, campuses, shortNames }: { slug: string; papers: CoursePaper[]; campuses: CourseCampus[]; shortNames: Record<string, string> }) {
  const [campus, setCampus] = useState('all');
  const [type, setType] = useState('all');
  const [search, setSearch] = useState('');
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo(0, 0);
  }, [campus, type, search]);

  useEffect(() => {
    // Restore the campus and material type of the selected card.
    const frame = requestAnimationFrame(() => {
      const remembered = takeCourseCampus(slug);
      if (!remembered || !campuses.some(entry => entry.id === remembered.campus)) return;
      setCampus(remembered.campus);
      if (papers.some(paper => paper.campus === remembered.campus && paper.category === remembered.type)) setType(remembered.type);
    });
    return () => cancelAnimationFrame(frame);
  }, [slug, campuses, papers]);

  const availableTypes = useMemo(() => typeOptions.filter(option => option.value === 'all' || papers.some(option.match)), [papers]);
  const query = search.trim().toLowerCase();
  const typeMatch = typeOptions.find(option => option.value === type)?.match ?? (() => true);
  const visible = papers.filter(paper => (campus === 'all' || paper.campus === campus) && typeMatch(paper) && (!query || paper.title.toLowerCase().includes(query)));

  return <section className={styles.archive} aria-labelledby="papers-title">
    <h2 id="papers-title" className="sr-only">Paper archive</h2>
    <div className={styles.toolbar}>
      <div className={styles.search}>
        <Icon name="search" size={18} />
        <input type="search" aria-label="Search papers in this course" placeholder="Search papers" value={search} onChange={event => setSearch(event.target.value)} />
        <span role="status" className="sr-only">{visible.length} {visible.length === 1 ? 'file' : 'files'}</span>
      </div>
      {campuses.length > 1 && <label className={styles.filter}>
        <span className="sr-only">Campus</span>
        <FilterSelect value={campus} onChange={event => setCampus(event.target.value)}>
          <option value="all">All campuses</option>
          {campuses.map(entry => <option key={entry.id} value={entry.id}>{shortNames[entry.id]}</option>)}
        </FilterSelect>
        <Icon name="chevron" size={15} />
      </label>}
      {availableTypes.length > 1 && <label className={styles.filter}>
        <span className="sr-only">Paper type</span>
        <FilterSelect value={type} onChange={event => setType(event.target.value)}>
          {availableTypes.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </FilterSelect>
        <Icon name="chevron" size={15} />
      </label>}
    </div>
    {visible.length ? <ul ref={listRef} className={styles.list} aria-labelledby="papers-title" tabIndex={0}>
      {visible.map(paper => {
        const url = `/api/papers?path=${encodeURIComponent(paper.path)}&source=${paper.campus}`;
        return <li key={`${paper.campus}:${paper.path}`} className={styles.row}>
          <a href={url} target="_blank" rel="nofollow noopener noreferrer" className={styles.paperLink}>
            <span className="paper-icon"><Icon name="file" size={21} /></span>
            <span className={styles.info}>
              <span className={styles.rowTitle}>{paper.title}</span>
              <span className={styles.meta}>
                <span>{paper.label}{campus === 'all' && campuses.length > 1 && <> · {shortNames[paper.campus]}</>} · {paper.fileType.toUpperCase()}</span>
                {paper.isSolution && <span className="solution-label"><Icon name="check" size={13} />Solution</span>}
              </span>
            </span>
            <span className={styles.open}>Open <Icon name="external" size={14} /></span>
          </a>
          <a href={`${url}&download=true`} rel="nofollow" download className={styles.download} aria-label={`Download ${paper.title}`} title="Download"><Icon name="download" size={17} /></a>
        </li>;
      })}
    </ul> : <div className={styles.empty}>
      <p>No papers match these filters.</p>
      <button className="text-button" onClick={() => { setCampus('all'); setType('all'); setSearch(''); }}>Clear filters</button>
    </div>}
  </section>;
}
