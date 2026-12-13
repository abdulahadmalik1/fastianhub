import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata(
  'Academic Time Machine & FAST Past Paper Repos, Synced | FastianHub',
  'FastianHub stays synced with Academic Time Machine and other FAST past paper repos. Browse papers by campus and visit the original student collections.',
  '/credits',
);

export default function CreditsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
