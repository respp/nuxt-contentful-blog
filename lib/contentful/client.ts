import { createClient } from 'contentful'
import type { CreateClientParams } from 'contentful'
import { fixtureAdapter } from './fixtureAdapter'

export interface ContentfulSettings {
  spaceId: string
  environment: string
  deliveryToken: string
  previewToken: string
}

export const DELIVERY_HOST = 'cdn.contentful.com'
export const PREVIEW_HOST = 'preview.contentful.com'

// Without a space id we talk to the local fixtures through an axios adapter,
// so the real SDK (link resolution included) still runs.
export function createContentfulClient(
  settings: ContentfulSettings,
  opts: { preview?: boolean; adapter?: CreateClientParams['adapter'] } = {},
) {
  const preview = opts.preview ?? false
  const useFixtures = !settings.spaceId
  const accessToken = preview ? settings.previewToken : settings.deliveryToken

  if (!useFixtures && !accessToken) {
    throw new Error(
      preview
        ? 'CONTENTFUL_PREVIEW_TOKEN is required for preview mode'
        : 'CONTENTFUL_DELIVERY_TOKEN is required',
    )
  }

  return createClient({
    space: settings.spaceId || 'fixtures',
    environment: settings.environment || 'master',
    accessToken: accessToken || 'fixtures',
    host: preview ? PREVIEW_HOST : DELIVERY_HOST,
    adapter: opts.adapter ?? (useFixtures ? fixtureAdapter : undefined),
  }).withoutUnresolvableLinks
}

export type BlogClient = ReturnType<typeof createContentfulClient>
