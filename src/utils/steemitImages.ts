/**
 * steemitimages.com (Steem's image proxy) no longer serves Hive images: it
 * answers with a small JSON error, which browsers block (ERR_BLOCKED_BY_ORB),
 * so posts that hard-code `https://steemitimages.com/<WxH>/<url>` or
 * `/p/<id>` thumbnails show empty boxes. images.hive.blog runs the same proxy
 * and accepts the same paths, so only the host is swapped.
 *
 * Only those proxy paths are rewritten. Direct uploads
 * (`steemitimages.com/DQm…/x.png`) still load from steemitimages and are not
 * on images.hive.blog (500), so they are left alone.
 *
 * Also drops `<…>` / `%3C…%3E` wrapped around the inner URL
 * (`/128x256/<https://…>`), which some posts carry from markdown autolinks.
 */
const STEEMIT_IMAGE_HOSTS = new Set(['steemitimages.com', 'www.steemitimages.com', 'cdn.steemitimages.com'])
const HIVE_IMAGE_PROXY = 'https://images.hive.blog'

const STEEMIT_PROXY_IN_TEXT = /https?:\/\/(?:www\.|cdn\.)?steemitimages\.com\/(?=(?:\d+x\d+|p)\/)/gi
const WRAPPED_INNER_URL = /(https:\/\/images\.hive\.blog\/\d+x\d+\/)(?:<|%3C)(https?:\/\/[^\s<>"']+?)(?:>|%3E)/gi

/**
 * Same rewrite over a whole post body, before rendering. Needed because the
 * content renderer skips its image function for any URL that already
 * contains "images.hive.blog", e.g.
 * `steemitimages.com/128x256/https://images.hive.blog/DQm…/x.png`.
 */
export function rewriteSteemitImagesInText(text: string): string {
  if (!text || !/steemitimages\.com/i.test(text)) return text
  return text.replace(STEEMIT_PROXY_IN_TEXT, 'https://images.hive.blog/').replace(WRAPPED_INNER_URL, '$1$2')
}

export function rewriteSteemitImagesUrl(url: string): string {
  if (!url || typeof url !== 'string') return url
  const trimmed = url.trim()
  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    return url
  }
  if (!STEEMIT_IMAGE_HOSTS.has(parsed.hostname.toLowerCase())) return url
  if (!/^\/(?:\d+x\d+|p)\//i.test(parsed.pathname)) return url
  // Keep the path exactly as written (URL() would normalise "https://" inside it).
  const rest = trimmed.replace(/^https?:\/\/[^/]+/i, '')
  const cleaned = rest.replace(/^(\/\d+x\d+\/)(?:<|%3C)(.*?)(?:>|%3E)$/i, '$1$2')
  return `${HIVE_IMAGE_PROXY}${cleaned}`
}
