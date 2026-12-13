import type { CampusMetadata } from '@/lib/papers';

// Loads a campus's file lists once per visit; later calls reuse the same request.
const requests = new Map<string, Promise<CampusMetadata>>();

export function loadCampusArchive(campus: string, version: string): Promise<CampusMetadata> {
  const key = `${campus}@${version}`;
  let request = requests.get(key);
  if (!request) {
    request = fetch(`/api/archive/${campus}?v=${encodeURIComponent(version)}`)
      .then(response => {
        if (!response.ok) throw new Error(`Archive ${campus} returned ${response.status}`);
        return response.json() as Promise<CampusMetadata>;
      })
      .catch(error => {
        requests.delete(key); // allow a retry on the next attempt
        throw error;
      });
    requests.set(key, request);
  }
  return request;
}
