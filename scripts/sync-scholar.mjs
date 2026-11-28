#!/usr/bin/env node
/**
 * Sync publications + citation metrics from Google Scholar into public/scholar.json.
 *
 * Runs daily from .github/workflows/sync-scholar.yml.
 *  - If SERPAPI_KEY is set, uses SerpAPI's Google Scholar Author API (reliable from CI).
 *  - Otherwise scrapes the public profile page directly (Google may rate-limit CI IPs).
 * If fetching fails, the existing scholar.json is left untouched so the site never
 * loses data.
 *
 * Manual tweaks (e.g. marking a book chapter as "Accepted") live in
 * scripts/scholar-overrides.json and are re-applied on every sync.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'public', 'scholar.json');
const OVERRIDES = path.join(__dirname, 'scholar-overrides.json');

const USER_ID = process.env.SCHOLAR_USER_ID || 'SG5fTiYAAAAJ';
const SERPAPI_KEY = process.env.SERPAPI_KEY || '';
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';

const decode = (s = '') =>
  s
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, ' ')
    .trim();

export function guessType(venue = '') {
  const v = venue.toLowerCase();
  if (/chapter|book|lecture notes|handbook|edited volume/.test(v)) return 'book_chapter';
  if (/conference|proceedings|symposium|workshop|congress|\bic[a-z]{2,}|summit/.test(v)) return 'conference';
  if (/arxiv|preprint|ssrn|research square|techrxiv/.test(v)) return 'preprint';
  if (/thesis|dissertation/.test(v)) return 'thesis';
  return 'journal';
}

const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);

// ---------- Direct scrape ----------
async function scrapeDirect() {
  const all = [];
  let profile = {};
  for (let cstart = 0; cstart < 1000; cstart += 100) {
    const url = `https://scholar.google.com/citations?user=${USER_ID}&hl=en&cstart=${cstart}&pagesize=100&sortby=pubdate`;
    const res = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' } });
    if (!res.ok) throw new Error(`Scholar HTTP ${res.status}`);
    const html = await res.text();
    if (html.includes('gs_captcha') || html.includes('/sorry/')) throw new Error('Scholar CAPTCHA');

    if (cstart === 0) {
      const name = decode(html.match(/id="gsc_prf_in"[^>]*>([\s\S]*?)<\/div>/)?.[1]);
      const affiliation = decode(html.match(/class="gsc_prf_il"[^>]*>([\s\S]*?)<\/div>/)?.[1]);
      const stats = [...html.matchAll(/class="gsc_rsb_std">(\d*)<\/td>/g)].map((m) => Number(m[1] || 0));
      const since = decode(html.match(/class="gsc_rsb_sth">([\s\S]*?)<\/th>\s*<\/tr>/)?.[1] || '');
      profile = {
        name,
        affiliation,
        metrics: {
          citations: stats[0] ?? 0,
          citationsSince: stats[1] ?? 0,
          hIndex: stats[2] ?? 0,
          hIndexSince: stats[3] ?? 0,
          i10Index: stats[4] ?? 0,
          i10IndexSince: stats[5] ?? 0,
          sinceLabel: since.replace(/^All\s*/i, '').trim() || undefined,
        },
      };
    }

    const rows = [...html.matchAll(/<tr class="gsc_a_tr">([\s\S]*?)<\/tr>/g)].map((m) => m[1]);
    for (const row of rows) {
      const a = row.match(/<a href="([^"]+)" class="gsc_a_at">([\s\S]*?)<\/a>/);
      if (!a) continue;
      const grays = [...row.matchAll(/<div class="gs_gray">([\s\S]*?)<\/div>/g)].map((m) => decode(m[1]));
      const cites = Number(decode(row.match(/class="gsc_a_ac[^"]*"[^>]*>([\s\S]*?)<\/a>/)?.[1]) || 0);
      const year = Number(decode(row.match(/class="gsc_a_h gsc_a_hc gs_ibl">([\s\S]*?)<\/span>/)?.[1]) || 0);
      all.push({
        title: decode(a[2]),
        link: 'https://scholar.google.com' + a[1].replace(/&amp;/g, '&'),
        authors: grays[0] || '',
        venue: (grays[1] || '').replace(/,\s*\d{4}\s*$/, ''),
        year: year || null,
        citations: cites,
      });
    }
    if (rows.length < 100) break;
    await new Promise((r) => setTimeout(r, 1500));
  }
  return { profile, articles: all };
}

// ---------- SerpAPI ----------
async function scrapeSerpApi() {
  const all = [];
  let profile = {};
  for (let start = 0; start < 1000; start += 100) {
    const url = `https://serpapi.com/search.json?engine=google_scholar_author&author_id=${USER_ID}&hl=en&num=100&start=${start}&sort=pubdate&api_key=${SERPAPI_KEY}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`SerpAPI HTTP ${res.status}`);
    const data = await res.json();
    if (data.error) throw new Error(`SerpAPI: ${data.error}`);
    if (start === 0) {
      const t = data.cited_by?.table || [];
      const get = (k) => t.find((x) => x[k])?.[k] || {};
      const c = get('citations');
      const h = get('h_index');
      const i10 = get('i10_index');
      const sinceKey = Object.keys(c).find((k) => k.startsWith('since_'));
      profile = {
        name: data.author?.name,
        affiliation: data.author?.affiliations,
        metrics: {
          citations: c.all ?? 0,
          citationsSince: sinceKey ? c[sinceKey] : 0,
          hIndex: h.all ?? 0,
          hIndexSince: sinceKey ? h[sinceKey] : 0,
          i10Index: i10.all ?? 0,
          i10IndexSince: sinceKey ? i10[sinceKey] : 0,
          sinceLabel: sinceKey?.replace('since_', 'Since '),
        },
      };
    }
    const arts = data.articles || [];
    for (const a of arts) {
      all.push({
        title: a.title,
        link: a.link,
        authors: a.authors || '',
        venue: (a.publication || '').replace(/,\s*\d{4}\s*$/, ''),
        year: Number(a.year) || null,
        citations: a.cited_by?.value || 0,
      });
    }
    if (arts.length < 100) break;
  }
  return { profile, articles: all };
}

async function readJson(file, fallback) {
  try {
    return JSON.parse(await fs.readFile(file, 'utf8'));
  } catch {
    return fallback;
  }
}

const norm = (s = '') => s.toLowerCase().replace(/[^a-z0-9]/g, '');

function applyOverrides(pubs, overrides) {
  const byTitle = overrides.byTitle || {};
  const typeRules = overrides.byType || {};
  return pubs.map((p) => {
    let out = { ...p };
    if (typeRules[out.type]) out = { ...out, ...typeRules[out.type] };
    for (const [title, patch] of Object.entries(byTitle)) {
      if (norm(out.title).includes(norm(title)) || norm(title).includes(norm(out.title))) out = { ...out, ...patch };
    }
    return out;
  });
}

async function main() {
  const previous = await readJson(OUT, null);
  const overrides = await readJson(OVERRIDES, {});

  let result;
  try {
    result = SERPAPI_KEY ? await scrapeSerpApi() : await scrapeDirect();
  } catch (err) {
    console.error(`⚠️  Scholar sync failed: ${err.message}. Keeping existing data.`);
    process.exit(0);
  }
  if (!result.articles.length) {
    console.error('⚠️  No articles returned. Keeping existing data.');
    process.exit(0);
  }

  const publications = applyOverrides(
    result.articles.map((a) => ({
      id: `scholar-${slugify(a.title)}`,
      slug: slugify(a.title),
      title: a.title,
      authors: a.authors.split(',').map((s) => s.trim()).filter(Boolean),
      venue: a.venue,
      year: a.year,
      citations: a.citations,
      type: guessType(a.venue),
      status: 'published',
      scholarUrl: a.link,
    })),
    overrides,
  );

  const payload = {
    source: 'Google Scholar',
    profileUrl: `https://scholar.google.com/citations?user=${USER_ID}&hl=en`,
    updatedAt: new Date().toISOString(),
    ...result.profile,
    publications,
  };

  const strip = (o) => JSON.stringify({ ...o, updatedAt: undefined });
  if (previous && strip(previous) === strip(payload)) {
    console.log('No changes since last sync.');
    return;
  }
  await fs.writeFile(OUT, JSON.stringify(payload, null, 2) + '\n');
  console.log(`✅ Synced ${publications.length} publications, ${payload.metrics?.citations ?? 0} citations.`);
}

main();
