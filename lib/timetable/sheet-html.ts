// Reads a public Google Sheet through its "htmlview" pages, which need no API key.
// Each tab comes back as an HTML table; this turns it into a grid of cells with the
// same shape the Sheets API returns (merged cells: text in the top-left cell only).

export type Cell = { text: string; bg: string | null; fg: string | null; bold: boolean };
export type SheetTab = { title: string; grid: Cell[][] };
export type Spreadsheet = { id: string; title: string; tabs: SheetTab[] };

const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function decode(text: string) {
  return text
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCharCode(parseInt(code, 16)))
    .replace(/&([a-z]+);/gi, (match, name) => entities[name.toLowerCase()] ?? match);
}

function cellText(html: string) {
  return decode(html.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '')).replace(/ /g, ' ').trim();
}

function shortHex(color: string) {
  const hex = color.toLowerCase();
  return hex.length === 4 ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}` : hex;
}

/** Parses one tab's HTML (from /htmlview/sheet?gid=…) into a grid. */
export function parseSheetHtml(html: string): Cell[][] {
  const styles = new Map<string, Omit<Cell, 'text'>>();
  for (const [, name, body] of html.matchAll(/\.(s\d+)\{([^}]*)\}/g)) {
    const bg = body.match(/background-color:\s*(#[0-9a-f]{3,6})/i)?.[1];
    const fg = body.match(/(?:^|;)\s*color:\s*(#[0-9a-f]{3,6})/i)?.[1];
    styles.set(name, { bg: bg ? shortHex(bg) : null, fg: fg ? shortHex(fg) : null, bold: /font-weight:\s*bold/i.test(body) });
  }

  // Hidden rows and columns are left out of the HTML, so read each one's real
  // index from its header id ("…C12", "…R40") instead of counting.
  const head = html.slice(html.indexOf('<thead'), html.indexOf('</thead>'));
  const columns = [...head.matchAll(/<th id="\d+C(\d+)"/g)].map(([, n]) => Number(n));
  const body = html.slice(html.indexOf('<tbody'), html.indexOf('</tbody>'));
  const grid: Cell[][] = [];
  const taken = new Set<string>(); // visible cells covered by a rowspan from above
  for (const [, row] of body.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
    const cells = [...row.matchAll(/<td([^>]*)>([\s\S]*?)<\/td>/g)].filter(([, attrs]) => !/freezebar-cell/.test(attrs));
    const rowId = row.match(/<th id="\d+R(\d+)"/)?.[1];
    if (!cells.length || rowId === undefined) continue;
    const r = Number(rowId);
    grid[r] ||= [];
    let v = 0; // position among the visible columns
    for (const [, attrs, inner] of cells) {
      while (taken.has(`${r}:${v}`)) v++;
      const className = attrs.match(/class="([^"]*)"/)?.[1] ?? '';
      const style = className.split(/\s+/).map(name => styles.get(name)).find(Boolean) ?? { bg: null, fg: null, bold: false };
      const colspan = Number(attrs.match(/colspan="(\d+)"/)?.[1] ?? 1);
      const rowspan = Number(attrs.match(/rowspan="(\d+)"/)?.[1] ?? 1);
      for (let dr = 0; dr < rowspan; dr++) {
        for (let dc = 0; dc < colspan; dc++) {
          const target = (grid[r + dr] ||= []);
          target[columns[v + dc] ?? v + dc] = { ...style, text: dr === 0 && dc === 0 ? cellText(inner) : '' };
          if (dr > 0) taken.add(`${r + dr}:${v + dc}`);
        }
      }
      v += colspan;
    }
  }
  const empty = (): Cell => ({ text: '', bg: null, fg: null, bold: false });
  return Array.from(grid, row => Array.from(row ?? [], cell => cell ?? empty()));
}

const viewUrl = (id: string) => `https://docs.google.com/spreadsheets/d/${id}/htmlview`;

async function fetchText(url: string) {
  // Give up after 8 seconds: a slow sheet must never hold the site up.
  const response = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (FastianHub timetable sync)' }, cache: 'no-store', signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText} for ${url}`);
  return response.text();
}

/** Downloads every tab of a public spreadsheet. */
export async function fetchSpreadsheet(id: string, wantTab: (title: string) => boolean = () => true): Promise<Spreadsheet> {
  const page = await fetchText(viewUrl(id));
  const title = decode(page.match(/<title>([^<]*)/)?.[1] ?? '').replace(/\s*-\s*Google (Drive|Sheets)\s*$/, '').trim();
  const tabs = [...page.matchAll(/items\.push\(\{name: "((?:[^"\\]|\\.)*)", pageUrl: "[^"]*", gid: "(\d+)"/g)]
    .map(([, name, gid]) => ({ title: JSON.parse(`"${name}"`) as string, gid }));
  if (!tabs.length) throw new Error(`No tabs found in ${viewUrl(id)}: is the sheet still public?`);
  const wanted = tabs.filter(tab => wantTab(tab.title));
  const grids = await Promise.all(wanted.map(tab => fetchText(`${viewUrl(id)}/sheet?headers=false&gid=${tab.gid}`).then(parseSheetHtml)));
  return { id, title, tabs: wanted.map((tab, index) => ({ title: tab.title, grid: grids[index] })) };
}
