// IndexNow on deploy: tell Bing and its partners which pages changed, the moment a production deploy
// succeeds. Pure logic here, with the network and the store injected, so it runs in a test without
// Netlify. The function in ../functions/on-deploy.mts wires it up.

export type Fetcher = (url: string, init?: RequestInit) => Promise<Response>
/** One JSON document per key; `get` gives null when nothing was stored yet. */
export type TagStore = { get(key: string): Promise<unknown>; set(key: string, value: Record<string, string>): Promise<void> }

export const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow'
export const TAGS_KEY = 'tags'
/** IndexNow keys: 8 to 128 characters of a-z, A-Z, 0-9 and dashes. */
export const KEY_SHAPE = /^[A-Za-z0-9-]{8,128}$/
const IN_FLIGHT = 8
/** IndexNow takes up to 10,000 URLs a call; a site this size never nears it. */
const MAX_URLS = 10_000

const decode = (s: string): string => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")

/** Every `<loc>` of the given entries (`<url>` in a sitemap, `<sitemap>` in a sitemap index), in order, deduplicated. */
function locs(xml: string, entry: 'url' | 'sitemap'): string[] {
  const out: string[] = []
  const seen = new Set<string>()
  const pattern = new RegExp(`<${entry}>[\\s\\S]*?<loc>\\s*(?:<!\\[CDATA\\[)?([^<\\]]+?)(?:\\]\\]>)?\\s*</loc>[\\s\\S]*?</${entry}>`, 'g')
  for (const m of xml.matchAll(pattern)) {
    const loc = decode((m[1] ?? '').trim())
    if (loc !== '' && !seen.has(loc)) {
      seen.add(loc)
      out.push(loc)
    }
  }
  return out
}

/** Every page of a sitemap. A sitemap index yields nothing here. */
export const sitemapLocs = (xml: string): string[] => locs(xml, 'url')
/** Every child sitemap of a sitemap index. A plain sitemap yields nothing here. */
export const sitemapIndexLocs = (xml: string): string[] => locs(xml, 'sitemap')

/** A tag that changes when the page does: the ETag Netlify serves, else Last-Modified. Pages that don't answer 200 are left out. */
export async function pageTags(urls: readonly string[], fetcher: Fetcher): Promise<Map<string, string>> {
  const tags = new Map<string, string>()
  const queue = [...urls]
  const worker = async (): Promise<void> => {
    for (let url = queue.shift(); url !== undefined; url = queue.shift()) {
      try {
        const res = await fetcher(url, { method: 'HEAD', redirect: 'manual' })
        if (res.status !== 200) continue
        const tag = res.headers.get('etag') ?? res.headers.get('last-modified')
        if (tag !== null && tag !== '') tags.set(url, tag)
      } catch {
        // A page that didn't answer is simply not submitted this time.
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(IN_FLIGHT, queue.length) }, worker))
  return tags
}

const isTagRecord = (v: unknown): v is Record<string, string> => typeof v === 'object' && v !== null && !Array.isArray(v) && Object.values(v).every((x) => typeof x === 'string')

/** URLs whose tag differs from the stored one, plus new ones. With nothing stored yet, every URL (the first run submits the site once). */
export function changedUrls(now: ReadonlyMap<string, string>, before: unknown): string[] {
  const prev = isTagRecord(before) ? before : null
  return [...now].filter(([url, tag]) => prev === null || prev[url] !== tag).map(([url]) => url)
}

export type Submission = { status: number; count: number }

/** One POST for the lot; IndexNow answers 200 or 202 when it took them. */
export async function submit(siteUrl: string, key: string, urls: readonly string[], fetcher: Fetcher): Promise<Submission> {
  const host = new URL(siteUrl).hostname
  const urlList = urls.slice(0, MAX_URLS)
  const res = await fetcher(INDEXNOW_ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host, key, keyLocation: `${siteUrl.replace(/\/$/, '')}/${key}.txt`, urlList }),
  })
  return { status: res.status, count: urlList.length }
}

export type RunResult = { pages: number; changed: number; first: boolean; submission: Submission | null }

/**
 * Reads the sitemap, tags every page, submits what changed since the last run, and stores the new
 * tags only when IndexNow accepted them, so a refused batch is retried on the next deploy.
 */
export async function runIndexNow(siteUrl: string, key: string, fetcher: Fetcher, store: TagStore): Promise<RunResult> {
  if (!KEY_SHAPE.test(key)) throw new Error('INDEXNOW_KEY must be 8 to 128 letters, digits or dashes')
  const base = siteUrl.replace(/\/$/, '')
  const sitemap = await fetcher(`${base}/sitemap.xml`)
  if (sitemap.status !== 200) throw new Error(`sitemap.xml answered ${String(sitemap.status)}`)
  const xml = await sitemap.text()
  let urls = sitemapLocs(xml)
  if (urls.length === 0) {
    // @astrojs/sitemap answers /sitemap.xml with an index (via the Netlify redirect); the pages are in its children.
    const children = await Promise.all(sitemapIndexLocs(xml).map(async (loc) => {
      const res = await fetcher(loc)
      return res.status === 200 ? sitemapLocs(await res.text()) : []
    }))
    urls = [...new Set(children.flat())]
  }
  const tags = await pageTags(urls, fetcher)
  const before = await store.get(TAGS_KEY)
  const changed = changedUrls(tags, before)
  const result: RunResult = { pages: tags.size, changed: changed.length, first: !isTagRecord(before), submission: null }
  if (changed.length === 0) return result
  result.submission = await submit(base, key, changed, fetcher)
  if (result.submission.status === 200 || result.submission.status === 202) await store.set(TAGS_KEY, Object.fromEntries(tags))
  return result
}
