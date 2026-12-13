import Link from 'next/link';
import rawContributors from '@/data/contributors.json';
import pastPapersData from '@/data/pastPapers.json';
import Icon from '@/components/Icon';
import { campusOptions } from '@/lib/campuses';

export default function CreditsPage() {
  const contributors = rawContributors.filter(contributor => contributor.verified);
  return <div className="app-shell credits-page">
    <header className="site-header"><div className="container header-inner"><Link href="/" className="brand" aria-label="FastianHub home"><span className="brand-mark"><Icon name="book" size={22} /></span><span>Fastian<span className="brand-light">Hub</span><small>THE STUDENT ARCHIVE</small></span></Link><Link href="/" className="text-button">Past papers <Icon name="arrow" size={18} /></Link></div></header>
    <main className="container">
      <section className="credits-intro">
        <p className="eyebrow">THE PEOPLE BEHIND THE PAPERS</p>
        <h1>A shared effort.<br /><em>A little gratitude.</em></h1>
        <p>Students across FAST shared the papers that helped them study. FastianHub stays synced with Academic Time Machine and the other student repositories below.</p>
      </section>
      <div className="credits-grid">
        {contributors.map(contributor => {
          const campus = campusOptions.find(option => option.id === contributor.campusId);
          const count = campus && pastPapersData.campuses[campus.id]?.totalFiles;
          const synced = typeof count === 'number';
          const source = contributor.sourceName.split('/').pop()?.replaceAll('-', ' ');

          return (
            <article key={contributor.id} className="credit-card">
              <div className="credit-meta">
                <span className="course-icon"><Icon name="book" size={20} />{contributor.campus}</span>
                {synced && <span className="credit-sync"><Icon name="check" size={14} />Synced</span>}
              </div>
              <h2>{contributor.name}</h2>
              <p>{source}</p>
              <p>{synced ? count.toLocaleString('en-US') + ' papers and resources' : 'Count unavailable'}</p>
              <div className="credit-actions">
                {campus && (
                  <Link href={`/campus/${campus.slug}`} className="text-button">
                    Browse {pastPapersData.campuses[campus.id]?.shortName ?? campus.name} <Icon name="arrow" size={15} />
                  </Link>
                )}
                <a href={contributor.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-button"
                  aria-label={`Original source for ${contributor.name}: ${contributor.sourceName}`}>
                  Original source <Icon name="external" size={15} />
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </main><footer className="container site-footer"><Link href="/">Back to past papers <Icon name="arrow" size={15} /></Link></footer>
  </div>;
}
