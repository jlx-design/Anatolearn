import { createClientFromRequest } from '../lib/base44.ts';
import { isAdminUser } from '../lib/admin.ts';
import { classifyLicense, stripHtml } from '../lib/licensing.ts';

// Imports chosen assets into the library, re-checks the licence server-side, blocks
// duplicates and refuses anything outside an approved source host.
const ALLOWED_HOSTS = ['upload.wikimedia.org', 'commons.wikimedia.org'];
const MAX_BATCH = 40;

function isAllowedUrl(value) {
  try {
    const url = new URL(String(value || ''));
    return url.protocol === 'https:' && ALLOWED_HOSTS.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`));
  } catch {
    return false;
  }
}

function normalizeSystem(value) {
  return String(value || '').trim().slice(0, 60);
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
    const action = String(body.action || 'import');

    if (action === 'progress') {
      const [total, imported, blocked, review, failed] = await Promise.all([
        base44.asServiceRole.entities.AnatomicalImage.count({}),
        base44.asServiceRole.entities.AnatomicalImage.count({ import_status: 'imported' }),
        base44.asServiceRole.entities.AnatomicalImage.count({ import_status: 'blocked_licence' }),
        base44.asServiceRole.entities.AnatomicalImage.count({ import_status: 'needs_review' }),
        base44.asServiceRole.entities.AnatomicalImage.count({ import_status: 'failed' }),
      ]);
      return Response.json({ progress: { total, imported, blocked, review, failed } });
    }

    if (action === 'retry_failed') {
      const { items } = await base44.asServiceRole.entities.AnatomicalImage.filter(
        { import_status: 'failed' },
        { sort: '-created_date', limit: 20 },
      );
      let recovered = 0;
      for (const image of items) {
        if (!isAllowedUrl(image.file_url)) {
          await base44.asServiceRole.entities.AnatomicalImage.update(image.id, {
            import_error: 'Source URL is not an approved anatomy host',
          });
          continue;
        }
        try {
          const probe = await fetch(image.file_url, {
            method: 'HEAD',
            headers: { 'User-Agent': 'JLxAnatolearn/1.0' },
            signal: AbortSignal.timeout(8000),
          });
          if (probe.ok) {
            await base44.asServiceRole.entities.AnatomicalImage.update(image.id, {
              import_status: 'imported',
              import_error: '',
            });
            recovered += 1;
          }
        } catch {
          // stays failed for the next retry
        }
      }
      return Response.json({ retried: items.length, recovered });
    }

    const incoming = Array.isArray(body.items) ? body.items.slice(0, MAX_BATCH) : [];
    if (!incoming.length) return Response.json({ error: 'Select at least one image to import' }, { status: 400 });

    const results = { imported: 0, blocked: 0, duplicates: 0, failed: 0, errors: [] };
    const seen = new Set();
    const candidates = [];

    for (const item of incoming) {
      const externalId = String(item.external_id || '').slice(0, 120);
      if (!externalId || seen.has(externalId)) {
        results.duplicates += 1;
        continue;
      }
      seen.add(externalId);
      if (!isAllowedUrl(item.image_url)) {
        results.failed += 1;
        results.errors.push(`${item.title || externalId}: image URL is not from an approved source`);
        continue;
      }
      candidates.push({ ...item, external_id: externalId });
    }

    if (candidates.length) {
      const existing = await base44.asServiceRole.entities.AnatomicalImage.filter(
        { external_id: { $in: candidates.map((item) => item.external_id) } },
        { limit: 50 },
      );
      const existingIds = new Set((existing.items || []).map((image) => image.external_id));
      const fresh = candidates.filter((item) => !existingIds.has(item.external_id));
      results.duplicates += candidates.length - fresh.length;

      const records = fresh.map((item) => {
        const licence = classifyLicense(item.license_name, item.license_url);
        const permitted = licence.verified && licence.redistribution_allowed && licence.commercial_use_allowed;
        if (!permitted) results.blocked += 1;
        return {
          title: stripHtml(item.title).slice(0, 160) || 'Untitled anatomy plate',
          description: stripHtml(item.title).slice(0, 300),
          file_url: item.image_url,
          thumbnail_url: item.thumbnail_url || item.image_url,
          source_title: stripHtml(item.source_title) || 'Wikimedia Commons',
          source_url: item.source_page_url,
          source_key: item.source_key || 'wikimedia',
          external_id: item.external_id,
          creator: stripHtml(item.creator).slice(0, 200),
          attribution: stripHtml(item.attribution_text).slice(0, 500),
          license_name: licence.license_name,
          license_url: licence.license_url,
          licence: licence.license_name,
          commercial_use_allowed: licence.commercial_use_allowed,
          redistribution_allowed: licence.redistribution_allowed,
          modification_allowed: licence.modification_allowed,
          image_width: Number(item.image_width) || 0,
          image_height: Number(item.image_height) || 0,
          image_format: String(item.image_format || '').slice(0, 12),
          tags: Array.isArray(item.tags) ? item.tags.slice(0, 8) : ['wikimedia'],
          anatomical_system: normalizeSystem(item.anatomical_system || body.system),
          region: String(body.region || '').slice(0, 40),
          category: 'Anatomical illustration',
          difficulty: 'basic',
          verified: false,
          access_tier: 'free',
          import_status: permitted ? 'needs_review' : 'blocked_licence',
          import_error: permitted ? '' : 'Licence does not confirm commercial rights and redistribution',
          status: 'draft',
          pin_count: 0,
        };
      });

      if (records.length) {
        const created = await base44.asServiceRole.entities.AnatomicalImage.bulkCreate(records);
        results.imported = created.length;
      }
    }

    return Response.json(results);
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
