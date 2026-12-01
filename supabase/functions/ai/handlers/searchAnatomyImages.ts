import { createClientFromRequest } from '../lib/base44.ts';
import { isAdminUser } from '../lib/admin.ts';
import { stripHtml, classifyLicense, buildAttribution } from '../lib/licensing.ts';

// Live search of external anatomy collections.
// Wikimedia Commons is queried through its official MediaWiki API (no scraping).
// Servier Medical Art and the Visible Human Project expose no public search API;
// they are reported honestly as not connected rather than faked.

const USER_AGENT = 'JLxAnatolearn/1.0 (anatomy practical preparation; contact via app)';
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const SOURCES = [
  {
    key: 'wikimedia',
    name: 'Wikimedia Commons',
    status: 'connected',
    note: 'MediaWiki API, licence metadata read per file. Licensed anatomy illustrations and dissections only.',
  },
  {
    key: 'servier',
    name: 'Servier Medical Art',
    status: 'not_connected',
    note: 'CC BY 4.0 illustration set with no public search API. Import from a downloaded Servier dataset via CSV, or upload the licensed files directly.',
  },
  {
    key: 'visible_human',
    name: 'Visible Human Project',
    status: 'not_connected',
    note: 'Distributed as a large downloadable dataset by the U.S. National Library of Medicine. Requires a bulk upload after download; not queryable over an API.',
  },
];

function cleanUrl(value) {
  try {
    const url = new URL(String(value || ''));
    url.search = '';
    return url.toString();
  } catch {
    return String(value || '');
  }
}

function cleanTitle(raw) {
  return String(raw || '')
    .replace(/^File:/i, '')
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/_/g, ' ')
    .trim();
}

function searchTerm({ term, system, region, structure }) {
  const parts = [term, structure, system, region].filter(Boolean).join(' ');
  return `${parts || 'human anatomy'} anatomy filetype:bitmap`;
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!(user.role === 'admin' || isAdminUser(user))) {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const source = String(body.source || 'wikimedia');
    const sourceInfo = SOURCES.find((item) => item.key === source);
    if (!sourceInfo) return Response.json({ error: 'Unknown image source' }, { status: 400 });
    if (sourceInfo.status !== 'connected') {
      return Response.json({ sources: SOURCES, results: [], not_connected: sourceInfo.note });
    }

    const limit = Math.min(Math.max(Number(body.limit) || 24, 6), 50);
    const term = searchTerm({
      term: String(body.term || '').slice(0, 80),
      system: String(body.system || '').slice(0, 40),
      region: String(body.region || '').slice(0, 40),
      structure: String(body.structure || '').slice(0, 60),
    });

    const url = new URL('https://commons.wikimedia.org/w/api.php');
    url.searchParams.set('action', 'query');
    url.searchParams.set('format', 'json');
    url.searchParams.set('generator', 'search');
    url.searchParams.set('gsrsearch', term);
    url.searchParams.set('gsrnamespace', '6');
    url.searchParams.set('gsrlimit', String(limit));
    url.searchParams.set('prop', 'imageinfo');
    url.searchParams.set('iiprop', 'url|size|mime|extmetadata');
    url.searchParams.set('iiurlwidth', '480');

    const response = await fetch(url.toString(), {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) {
      return Response.json({ error: `Wikimedia Commons returned ${response.status}` }, { status: 502 });
    }
    const payload = await response.json();
    const pages = payload?.query?.pages ? Object.values(payload.query.pages) : [];

    const results = pages
      .map((page) => {
        const info = page.imageinfo?.[0];
        if (!info || !ALLOWED_MIME.includes(info.mime)) return null;
        const meta = info.extmetadata || {};
        const licenseName = stripHtml(meta.LicenseShortName?.value);
        const license = classifyLicense(licenseName, meta.LicenseUrl?.value || info.descriptionurl);
        const creator = stripHtml(meta.Artist?.value).slice(0, 200);
        const title = cleanTitle(page.title);
        return {
          external_id: `wikimedia:${page.pageid}`,
          source_key: 'wikimedia',
          source_title: 'Wikimedia Commons',
          title,
          source_page_url: info.descriptionurl,
          image_url: cleanUrl(info.url),
          thumbnail_url: cleanUrl(info.thumburl || info.url),
          image_width: Number(info.width) || 0,
          image_height: Number(info.height) || 0,
          image_format: String(info.mime || '').replace('image/', ''),
          creator,
          license_name: license.license_name,
          license_url: license.license_url,
          commercial_use_allowed: license.commercial_use_allowed,
          redistribution_allowed: license.redistribution_allowed,
          modification_allowed: license.modification_allowed,
          licence_verified: license.verified,
          attribution_text: buildAttribution({
            creator,
            license_name: license.license_name,
            source_title: 'Wikimedia Commons',
            source_url: info.descriptionurl,
          }),
          tags: ['wikimedia', 'anatomy'],
        };
      })
      .filter(Boolean);

    // Duplicate detection: flag anything already in the library.
    const ids = results.map((item) => item.external_id);
    const already = ids.length
      ? await base44.asServiceRole.entities.AnatomicalImage.filter({ external_id: { $in: ids } }, { limit: 50 })
          .then((page) => new Set((page.items || []).map((image) => image.external_id)))
          .catch(() => new Set())
      : new Set();

    return Response.json({
      sources: SOURCES,
      query: term,
      results: results.map((item) => ({ ...item, already_imported: already.has(item.external_id) })),
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
