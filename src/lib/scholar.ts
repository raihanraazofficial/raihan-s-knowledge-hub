import { useQuery } from '@tanstack/react-query';

/**
 * Google Scholar data, refreshed daily by .github/workflows/sync-scholar.yml.
 * We read the latest copy straight from GitHub so new citations show up
 * without a redeploy, falling back to the copy bundled with the build.
 */
const REMOTE_URL =
  'https://raw.githubusercontent.com/raihanraazofficial/raihan-s-knowledge-hub/main/public/scholar.json';
const LOCAL_URL = '/scholar.json';

export interface ScholarPublication {
  id: string;
  slug: string;
  title: string;
  authors: string[];
  venue: string;
  year: number | null;
  citations: number;
  type: 'journal' | 'conference' | 'book_chapter' | 'thesis' | 'preprint' | string;
  status: 'published' | 'accepted' | string;
  scholarUrl: string;
}

export interface ScholarData {
  source: string;
  profileUrl: string;
  updatedAt: string;
  name?: string;
  affiliation?: string;
  metrics?: {
    citations: number;
    citationsSince?: number;
    hIndex: number;
    hIndexSince?: number;
    i10Index: number;
    i10IndexSince?: number;
    sinceLabel?: string;
  };
  publications: ScholarPublication[];
}

async function load(url: string): Promise<ScholarData | null> {
  try {
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) return null;
    const data = (await res.json()) as ScholarData;
    return Array.isArray(data.publications) ? data : null;
  } catch {
    return null;
  }
}

export function useScholarData() {
  return useQuery({
    queryKey: ['google-scholar'],
    queryFn: async () => {
      const [remote, local] = await Promise.all([load(REMOTE_URL), load(LOCAL_URL)]);
      if (remote && local) return new Date(remote.updatedAt) >= new Date(local.updatedAt) ? remote : local;
      return remote || local;
    },
    staleTime: 60 * 60 * 1000,
  });
}

const norm = (s = '') => s.toLowerCase().replace(/[^a-z0-9]/g, '');

export function titlesMatch(a: string, b: string) {
  const x = norm(a);
  const y = norm(b);
  if (!x || !y) return false;
  return x === y || (Math.min(x.length, y.length) > 25 && (x.includes(y) || y.includes(x)));
}

/** Minimal shape both the DB rows and Scholar entries are mapped onto. */
export interface MergedPublication {
  id: string;
  title: string;
  slug: string;
  authors: string[];
  abstract: string;
  publication_type: string;
  journal_name: string | null;
  conference_name: string | null;
  volume: string | null;
  issue: string | null;
  pages: string | null;
  year: number;
  month: number | null;
  doi: string | null;
  pdf_url: string | null;
  keywords: string[];
  citation_count: number;
  is_featured: boolean;
  status?: string;
  scholar_url?: string;
  /** true when the paper only exists on Scholar (no detail page on this site) */
  external?: boolean;
}

/**
 * Google Scholar is the source of truth for the publication list and citation
 * counts. Papers that also exist in the site database keep their rich detail
 * page (abstract, PDF, DOI...).
 */
export function mergeWithScholar(dbPubs: any[], scholar?: ScholarData | null): MergedPublication[] {
  const db = (dbPubs || []).map((p) => ({ ...p, keywords: p.keywords || [], authors: p.authors || [] }));
  if (!scholar?.publications?.length) return db;

  const used = new Set<string>();
  const merged: MergedPublication[] = scholar.publications.map((s) => {
    const match = db.find((p) => !used.has(p.id) && titlesMatch(p.title, s.title));
    if (match) {
      used.add(match.id);
      return {
        ...match,
        citation_count: s.citations,
        year: match.year || s.year || 0,
        publication_type: s.status === 'accepted' && s.type === 'book_chapter' ? 'book_chapter' : match.publication_type,
        status: s.status,
        scholar_url: s.scholarUrl,
      };
    }
    const isConf = s.type === 'conference';
    return {
      id: s.id,
      title: s.title,
      slug: s.slug,
      authors: s.authors,
      abstract: '',
      publication_type: s.type,
      journal_name: isConf ? null : s.venue || null,
      conference_name: isConf ? s.venue || null : null,
      volume: null,
      issue: null,
      pages: null,
      year: s.year || new Date().getFullYear(),
      month: null,
      doi: null,
      pdf_url: null,
      keywords: [],
      citation_count: s.citations,
      is_featured: false,
      status: s.status,
      scholar_url: s.scholarUrl,
      external: true,
    };
  });

  // Keep site-only entries (e.g. accepted work not yet indexed by Scholar)
  db.forEach((p) => {
    if (!used.has(p.id)) merged.push(p);
  });

  return merged.sort((a, b) => (b.year || 0) - (a.year || 0) || (b.month || 0) - (a.month || 0));
}
