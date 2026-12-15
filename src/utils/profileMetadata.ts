/**
 * Which profile metadata to show: the account's `posting_json_metadata`
 * profile when it has one, otherwise `json_metadata`'s. The whole profile
 * comes from one source (no field-by-field mixing), so an old field left in
 * `json_metadata` (e.g. a steemit.com website) does not show once the
 * account keeps its profile in `posting_json_metadata`. Same rule as
 * hivemind's bridge.get_profile.
 */
export type HiveProfileFields = {
  name?: string;
  about?: string;
  location?: string;
  website?: string;
  profile_image?: string;
  cover_image?: string;
  [key: string]: unknown;
};

function profileOf(raw: unknown): HiveProfileFields | null {
  let parsed: unknown = raw;
  if (typeof raw === 'string') {
    if (!raw.trim()) return null;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  const profile = parsed && typeof parsed === 'object' ? (parsed as { profile?: unknown }).profile : null;
  return profile && typeof profile === 'object' && !Array.isArray(profile) ? (profile as HiveProfileFields) : null;
}

export function pickProfileMetadata(account: {
  posting_json_metadata?: unknown;
  json_metadata?: unknown;
} | null | undefined): HiveProfileFields | null {
  if (!account) return null;
  return profileOf(account.posting_json_metadata) ?? profileOf(account.json_metadata);
}
