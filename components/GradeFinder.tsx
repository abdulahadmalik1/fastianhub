'use client';

import { useState } from 'react';
import Icon from '@/components/Icon';
import styles from '@/components/GpaCalculator.module.css';
import page from '@/components/GpaPage.module.css';
import grading from '@/components/GradingPage.module.css';
import { formatGpa, gradePoints } from '@/lib/gpa';
import { absoluteCutoffs, gradeFor, gradeOnMca, ranges, relativeCutoffs } from '@/lib/grading';

type Scheme = 'relative' | 'absolute';

const parse = (value: string) => { const number = Number.parseFloat(value); return Number.isFinite(number) && number >= 0 && number <= 100 ? number : null; };

export default function GradeFinder() {
  const [scheme, setScheme] = useState<Scheme>('relative');
  const [marks, setMarks] = useState('');
  const [mca, setMca] = useState('');
  const score = parse(marks);
  const average = parse(mca);
  const cutoffs = scheme === 'absolute' ? absoluteCutoffs : average !== null ? relativeCutoffs(average) : null;
  const grade = cutoffs && score !== null ? gradeFor(score, cutoffs) : null;

  return <section className={styles.calculator} aria-label="Find your FAST grade">
    <div className={styles.tabs} role="tablist" aria-label="Grading scheme">
      {([['relative', 'Relative grading'], ['absolute', 'Absolute grading']] as const).map(([id, label]) =>
        <button key={id} type="button" role="tab" id={`scheme-tab-${id}`} aria-controls="scheme-panel" aria-selected={scheme === id} className={scheme === id ? styles.tabActive : styles.tab} onClick={() => setScheme(id)}>{label}</button>)}
    </div>
    <div className={styles.panel} role="tabpanel" id="scheme-panel" aria-labelledby={`scheme-tab-${scheme}`}>
      <div className={styles.fields}>
        <label className={styles.field}><span>Your total marks (%)</span>
          <input inputMode="decimal" value={marks} onChange={event => setMarks(event.target.value)} placeholder="e.g. 63" />
        </label>
        {scheme === 'relative' && <label className={styles.field}><span>Class MCA (%)</span>
          <input inputMode="decimal" value={mca} onChange={event => setMca(event.target.value)} placeholder="e.g. 55" />
        </label>}
        {scheme === 'absolute' && <div className={styles.field}><span>Your grade</span>
          <output className={grading.gradeBox} aria-live="polite">{grade ? `${grade} (${formatGpa(gradePoints[grade] ?? 0)})` : '–'}</output>
        </div>}
      </div>
      <p className={styles.hint}>{scheme === 'relative'
        ? 'MCA is the class average on Flex after outliers are removed. Your course outline says which scheme your teacher uses.'
        : `Fixed bands that do not depend on the class. Your course outline says which scheme your teacher uses.${score !== null && Math.round(score) !== score ? ` Your ${score}% is rounded to ${Math.round(score)}% first.` : ''}`}</p>

      {scheme === 'relative' && grade && score !== null ? <div className={styles.result} aria-live="polite" aria-atomic="true">
        <div className={styles.resultMain}><span>Your grade</span><strong>{grade}</strong></div>
        <div className={styles.resultMain}><span>Grade points</span><strong>{formatGpa(gradePoints[grade] ?? 0)}</strong></div>
        <p className={grade === 'F' ? styles.warning : styles.standing}>
          {scheme === 'relative' && average !== null ? `With an MCA of ${Math.round(average)}%, a student at the class average gets ${gradeOnMca(average)}. ` : ''}
          {Math.round(score) !== score ? `Your ${score}% is rounded to ${Math.round(score)}% first.` : ''}
        </p>
      </div> : (marks && score === null) || (scheme === 'relative' && mca && average === null)
        ? <p className={styles.prompt} aria-live="polite">Enter percentages from 0 to 100.</p>
        : null}

      {cutoffs && <details className={styles.repeats} open={scheme === 'relative'}>
        <summary>{scheme === 'relative' ? `Grade boundaries for MCA ${Math.round(average!)}%` : 'Absolute grade boundaries'}<Icon name="chevron" size={16} /></summary>
        <div className={`${page.tableWrap} ${grading.fit}`}>
          <table>
            <thead><tr><th scope="col">Grade</th><th scope="col">Total marks</th></tr></thead>
            <tbody>{ranges(cutoffs).map(row => <tr key={row.grade} aria-current={row.grade === grade ? 'true' : undefined}><th scope="row">{row.grade}</th><td>{row.range}</td></tr>)}</tbody>
          </table>
        </div>
      </details>}
    </div>
  </section>;
}
