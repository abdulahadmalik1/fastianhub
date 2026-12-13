import type { CampusId } from './papers';

// Only campuses with a browsable archive belong here. Legacy IDs are not campuses.
// Shared by the existing selector, SEO routes, and sitemap to prevent drift.
export const campusOptions = [
  { id: 'islamabad', name: 'Islamabad', slug: 'islamabad', searchName: 'Islamabad (ISB)' },
  { id: 'karachi', name: 'Karachi', slug: 'karachi', searchName: 'Karachi' },
  { id: 'lahore', name: 'Lahore', slug: 'lahore', searchName: 'Lahore' },
  { id: 'cfd', name: 'Chiniot–Faisalabad', slug: 'chiniot-faisalabad', searchName: 'Chiniot-Faisalabad (CFD)' },
] satisfies { id: CampusId; name: string; slug: string; searchName: string }[];

export type SupportedCampusId = (typeof campusOptions)[number]['id'];

export const campusPreferenceKey = 'fastianhub_past_papers_campus';

export function parseCampusPreference(value: string | null | undefined) {
  const id = value === 'central' ? 'lahore' : value;
  return campusOptions.find(campus => campus.id === id)?.id;
}

export function saveCampusPreference(campus: SupportedCampusId) {
  // The server needs this preference before it renders the homepage.
  try {
    document.cookie = `${campusPreferenceKey}=${campus}; Path=/; Max-Age=31536000; SameSite=Lax`;
  } catch { /* Cookies can be blocked independently of local storage. */ }
  try { localStorage.setItem(campusPreferenceKey, campus); } catch { /* Storage is optional. */ }
}

export function getCampusBySlug(slug: string) {
  return campusOptions.find(campus => campus.slug === slug);
}
