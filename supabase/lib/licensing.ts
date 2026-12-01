// Licence interpretation for imported anatomy assets.
// Only machine-readable licence metadata from the source is used; anything the
// source does not state stays unverified and is flagged for an administrator.

export function stripHtml(value) {
  return String(value || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const UPLOADS_AND_RESTRICTIONS = [
  'fair use', 'non-free', 'nonfree', 'copyright', 'all rights reserved',
];

// Returns the permissions a licence grants. `verified` is false whenever the
// licence could not be read with certainty, so the asset is never redistributed
// on an assumption.
export function classifyLicense(licenseName, licenseUrl) {
  const name = stripHtml(licenseName) || 'Unknown licence';
  const lower = name.toLowerCase();
  const url = String(licenseUrl || '');

  if (UPLOADS_AND_RESTRICTIONS.some((marker) => lower.includes(marker))) {
    return {
      license_name: name,
      license_url: url,
      commercial_use_allowed: false,
      redistribution_allowed: false,
      modification_allowed: false,
      verified: false,
    };
  }

  const isPublicDomain = lower.includes('public domain') || lower.includes('pd-') || lower === 'cc0' || lower.includes('cc0');
  const isCreativeCommons = lower.includes('cc by') || lower.includes('cc-by') || lower.includes('creative commons');
  const nonCommercial = /\bnc\b|non-?commercial/.test(lower);
  const noDerivatives = /\bnd\b|no-?deriv/.test(lower);
  const shareAlike = /\bsa\b|share-?alike/.test(lower);

  if (isPublicDomain) {
    return {
      license_name: name,
      license_url: url,
      commercial_use_allowed: true,
      redistribution_allowed: true,
      modification_allowed: true,
      verified: true,
    };
  }

  if (isCreativeCommons) {
    return {
      license_name: name,
      license_url: url,
      commercial_use_allowed: !nonCommercial,
      redistribution_allowed: true,
      modification_allowed: !noDerivatives,
      verified: true,
      share_alike: shareAlike,
    };
  }

  return {
    license_name: name,
    license_url: url,
    commercial_use_allowed: false,
    redistribution_allowed: false,
    modification_allowed: false,
    verified: false,
  };
}

export function buildAttribution({ creator, license_name, source_title, source_url }) {
  const parts = [];
  if (creator) parts.push(`${creator}`);
  if (license_name) parts.push(license_name);
  if (source_title) parts.push(source_title);
  if (source_url) parts.push(source_url);
  return parts.join(' · ');
}
