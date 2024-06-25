import { createContentfulClient } from '../lib/contentful/client'
import type { ContentfulSettings } from '../lib/contentful/client'
import { fixtureAdapter } from '../lib/contentful/fixtureAdapter'

export const noSpace: ContentfulSettings = {
  spaceId: '',
  environment: 'master',
  deliveryToken: '',
  previewToken: '',
}

// Wraps the fixture adapter to record what the SDK actually sent.
export function recordingClient(preview = false) {
  const calls: { url: string; params: Record<string, unknown>; auth: string }[] = []
  const client = createContentfulClient(noSpace, {
    preview,
    adapter: (config) => {
      calls.push({
        url: `${config.baseURL ?? ''}${config.url ?? ''}`,
        params: { ...config.params },
        auth: String(config.headers?.Authorization ?? ''),
      })
      return fixtureAdapter(config)
    },
  })
  return { client, calls }
}
