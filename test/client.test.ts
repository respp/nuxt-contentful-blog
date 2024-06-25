import { describe, expect, it } from 'vitest'
import { createContentfulClient } from '../lib/contentful/client'
import { fixtureAdapter } from '../lib/contentful/fixtureAdapter'

const real = { spaceId: 'space1', environment: 'master', deliveryToken: 'del', previewToken: 'pre' }

describe('createContentfulClient', () => {
  it('needs a delivery token once a space is set', () => {
    expect(() => createContentfulClient({ ...real, deliveryToken: '' })).toThrow('CONTENTFUL_DELIVERY_TOKEN')
  })

  it('needs a preview token for preview mode', () => {
    expect(() => createContentfulClient({ ...real, previewToken: '' }, { preview: true })).toThrow(
      'CONTENTFUL_PREVIEW_TOKEN',
    )
  })

  it('sends the preview token to the preview host', async () => {
    const seen: string[] = []
    const client = createContentfulClient(real, {
      preview: true,
      adapter: (config) => {
        seen.push(`${config.baseURL}${config.url} ${config.headers?.Authorization}`)
        return fixtureAdapter(config)
      },
    })
    await client.getEntries({ content_type: 'blogPost' })
    expect(seen).toHaveLength(1)
    expect(seen[0]).toMatch(/^https:\/\/preview\.contentful\.com.*\/spaces\/space1\/environments\/master\/entries Bearer pre$/)
  })
})
