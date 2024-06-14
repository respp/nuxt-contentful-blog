import type { H3Event } from 'h3'
import { createContentfulClient } from '~/lib/contentful/client'

// Preview is on only when ?preview=<secret> matches the configured secret.
export function blogClient(event: H3Event) {
  const { contentful } = useRuntimeConfig(event)
  const secret = getQuery(event).preview
  const preview = Boolean(contentful.previewSecret) && secret === contentful.previewSecret

  setResponseHeader(
    event,
    'cache-control',
    preview ? 'private, no-store' : 'public, s-maxage=60, stale-while-revalidate=600',
  )

  return { client: createContentfulClient(contentful, { preview }), preview }
}
