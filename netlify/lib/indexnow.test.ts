import assert from 'node:assert/strict'
import { test } from 'node:test'
import { changedUrls, pageTags, runIndexNow, sitemapIndexLocs, sitemapLocs, submit, type Fetcher, type TagStore } from './indexnow.ts'

const SITEMAP = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://www.crossfitdeluge.com/</loc><lastmod>2026-11-30</lastmod></url>
  <url><loc> https://www.crossfitdeluge.com/programs/?a=1&amp;b=2 </loc></url>
  <url><loc><![CDATA[https://www.crossfitdeluge.com/rates/]]></loc></url>
  <url><loc>https://www.crossfitdeluge.com/</loc></url>
</urlset>`

const SITEMAP_INDEX = '<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>https://www.crossfitdeluge.com/sitemap-0.xml</loc></sitemap></sitemapindex>'

const response = (status: number, headers: Record<string, string> = {}, body = ''): Response => new Response(body, { status, headers })

function memoryStore(initial: unknown = null): TagStore & { saved: Record<string, string> | null } {
  const s = {
    saved: null as Record<string, string> | null,
    value: initial,
    get: (): Promise<unknown> => Promise.resolve(s.value),
    set: (_key: string, value: Record<string, string>): Promise<void> => {
      s.saved = value
      s.value = value
      return Promise.resolve()
    },
  }
  return s
}

void test('sitemapLocs reads loc entries once each, trimmed, decoded, CDATA unwrapped', () => {
  assert.deepEqual(sitemapLocs(SITEMAP), ['https://www.crossfitdeluge.com/', 'https://www.crossfitdeluge.com/programs/?a=1&b=2', 'https://www.crossfitdeluge.com/rates/'])
  assert.deepEqual(sitemapLocs(SITEMAP_INDEX), [])
  assert.deepEqual(sitemapIndexLocs(SITEMAP_INDEX), ['https://www.crossfitdeluge.com/sitemap-0.xml'])
  assert.deepEqual(sitemapIndexLocs(SITEMAP), [])
})

void test('pageTags keeps the ETag, falls back to Last-Modified, drops non-200 and failures', async () => {
  const fetcher: Fetcher = (url, init) => {
    assert.equal(init?.method, 'HEAD')
    if (url.endsWith('/a/')) return Promise.resolve(response(200, { etag: '"abc-ssl"' }))
    if (url.endsWith('/b/')) return Promise.resolve(response(200, { 'last-modified': 'Mon, 01 Dec 2026 00:00:00 GMT' }))
    if (url.endsWith('/c/')) return Promise.resolve(response(301, { location: '/d/' }))
    return Promise.reject(new Error('ECONNRESET'))
  }
  const tags = await pageTags(['https://s/a/', 'https://s/b/', 'https://s/c/', 'https://s/e/'], fetcher)
  assert.deepEqual([...tags], [
    ['https://s/a/', '"abc-ssl"'],
    ['https://s/b/', 'Mon, 01 Dec 2026 00:00:00 GMT'],
  ])
})

void test('changedUrls submits everything on the first run, then only new or changed pages', () => {
  const now = new Map([
    ['https://s/', 'v2'],
    ['https://s/new/', 'v1'],
    ['https://s/same/', 'v1'],
  ])
  assert.deepEqual(changedUrls(now, null), ['https://s/', 'https://s/new/', 'https://s/same/'])
  assert.deepEqual(changedUrls(now, { 'https://s/': 'v1', 'https://s/same/': 'v1', 'https://s/gone/': 'v1' }), ['https://s/', 'https://s/new/'])
  assert.deepEqual(changedUrls(now, ['not', 'a', 'record']), ['https://s/', 'https://s/new/', 'https://s/same/'])
})

void test('submit posts the IndexNow body with the key file at the site root', async () => {
  const seen: { url: string; init: RequestInit | undefined }[] = []
  const fetcher: Fetcher = (url, init) => {
    seen.push({ url, init })
    return Promise.resolve(response(202))
  }
  const out = await submit('https://www.crossfitdeluge.com', 'a1b2c3d4e5f6a7b8', ['https://www.crossfitdeluge.com/rates/'], fetcher)
  assert.deepEqual(out, { status: 202, count: 1 })
  const [first] = seen
  assert.ok(first !== undefined)
  const { url, init } = first
  assert.equal(url, 'https://api.indexnow.org/indexnow')
  assert.deepEqual(JSON.parse(typeof init?.body === 'string' ? init.body : ''), {
    host: 'www.crossfitdeluge.com',
    key: 'a1b2c3d4e5f6a7b8',
    keyLocation: 'https://www.crossfitdeluge.com/a1b2c3d4e5f6a7b8.txt',
    urlList: ['https://www.crossfitdeluge.com/rates/'],
  })
})

void test('runIndexNow stores the tags only when IndexNow accepted the batch, and skips a quiet deploy', async () => {
  const calls: string[] = []
  const fetcherWith = (indexNowStatus: number): Fetcher => (url, init) => {
    calls.push(`${init?.method ?? 'GET'} ${url}`)
    if (url.endsWith('/sitemap.xml')) return Promise.resolve(response(200, {}, SITEMAP))
    if (url === 'https://api.indexnow.org/indexnow') return Promise.resolve(response(indexNowStatus))
    return Promise.resolve(response(200, { etag: url.endsWith('/rates/') ? '"r2"' : '"same"' }))
  }
  const refused = memoryStore(null)
  const r1 = await runIndexNow('https://www.crossfitdeluge.com/', 'a1b2c3d4e5f6a7b8', fetcherWith(403), refused)
  assert.deepEqual(r1, { pages: 3, changed: 3, first: true, submission: { status: 403, count: 3 } })
  assert.equal(refused.saved, null, 'a refused batch is retried next deploy')

  const store = memoryStore({ 'https://www.crossfitdeluge.com/': '"same"', 'https://www.crossfitdeluge.com/programs/?a=1&b=2': '"same"', 'https://www.crossfitdeluge.com/rates/': '"r1"' })
  const r2 = await runIndexNow('https://www.crossfitdeluge.com', 'a1b2c3d4e5f6a7b8', fetcherWith(200), store)
  assert.deepEqual(r2, { pages: 3, changed: 1, first: false, submission: { status: 200, count: 1 } })
  assert.equal(store.saved?.['https://www.crossfitdeluge.com/rates/'], '"r2"')

  calls.length = 0
  const r3 = await runIndexNow('https://www.crossfitdeluge.com', 'a1b2c3d4e5f6a7b8', fetcherWith(200), store)
  assert.deepEqual(r3, { pages: 3, changed: 0, first: false, submission: null })
  assert.ok(!calls.some((c) => c.includes('api.indexnow.org')), 'nothing to say, nothing sent')

  await assert.rejects(() => runIndexNow('https://s', 'short', fetcherWith(200), store), /INDEXNOW_KEY/)
  await assert.rejects(() => runIndexNow('https://s', 'a1b2c3d4e5f6a7b8', () => Promise.resolve(response(404)), store), /sitemap.xml answered 404/)
})

void test('runIndexNow follows a sitemap index to the pages in its child sitemaps', async () => {
  const fetcher: Fetcher = (url) => {
    if (url.endsWith('/sitemap.xml')) return Promise.resolve(response(200, {}, SITEMAP_INDEX))
    if (url.endsWith('/sitemap-0.xml')) return Promise.resolve(response(200, {}, SITEMAP))
    if (url === 'https://api.indexnow.org/indexnow') return Promise.resolve(response(200))
    return Promise.resolve(response(200, { etag: '"v1"' }))
  }
  const store = memoryStore(null)
  const r = await runIndexNow('https://www.crossfitdeluge.com', 'a1b2c3d4e5f6a7b8', fetcher, store)
  assert.deepEqual(r, { pages: 3, changed: 3, first: true, submission: { status: 200, count: 3 } })
  assert.deepEqual(Object.keys(store.saved ?? {}), ['https://www.crossfitdeluge.com/', 'https://www.crossfitdeluge.com/programs/?a=1&b=2', 'https://www.crossfitdeluge.com/rates/'])
})
