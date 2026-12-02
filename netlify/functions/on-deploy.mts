// Runs when a deploy succeeds: submits the pages that changed to IndexNow, so Bing and its partners
// see a fix within days instead of weeks. Needs INDEXNOW_KEY (8 to 128 letters, digits or dashes) in
// the site's Netlify environment; the build writes /<key>.txt from it. Without the key it only logs.
import { getStore } from '@netlify/blobs'
import type { DeploySucceededEvent } from '@netlify/functions'
import { runIndexNow, type TagStore } from '../lib/indexnow.ts'

export default {
  async deploySucceeded(event: DeploySucceededEvent): Promise<void> {
    if (event.deploy.context !== 'production') return
    const key = process.env['INDEXNOW_KEY']
    if (key === undefined || key === '') {
      console.warn('IndexNow: INDEXNOW_KEY is not set, nothing submitted')
      return
    }
    const blobs = getStore('indexnow')
    const store: TagStore = {
      get: (k) => blobs.get(k, { type: 'json' }),
      set: async (k, v) => {
        await blobs.setJSON(k, v)
      },
    }
    const siteUrl = event.site.url !== '' ? event.site.url : (process.env['URL'] ?? '')
    const result = await runIndexNow(siteUrl, key, fetch, store)
    // eslint-disable-next-line no-console -- the function log is the only record of what was submitted
    console.log(`IndexNow: ${String(result.changed)} of ${String(result.pages)} pages ${result.first ? 'submitted (first run)' : 'changed'}${result.submission ? `, IndexNow answered ${String(result.submission.status)}` : ''}`)
  },
}
