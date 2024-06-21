import space from '../../fixtures/space.json'
import type { CreateClientParams } from 'contentful'

type Adapter = NonNullable<CreateClientParams['adapter']>
type RawEntry = (typeof space.published)[number]

// A tiny stand-in for the Content Delivery / Preview APIs. It answers
// GET .../entries with the same shape Contentful sends (items + includes),
// so link resolution and our mapping run exactly like in production.
export const fixtureAdapter: Adapter = async (config) => {
  const url = `${config.baseURL ?? ''}${config.url ?? ''}`
  const preview = url.includes('preview.contentful.com')

  if (!/\/entries\/?$/.test(url)) {
    return respond(config, 404, { sys: { type: 'Error', id: 'NotFound' } })
  }

  const params: Record<string, string | number | undefined> = config.params ?? {}
  const all: RawEntry[] = preview ? [...space.published, ...space.drafts] : space.published

  let items = all.filter((e) => !params.content_type || e.sys.contentType?.sys.id === params.content_type)
  if (params['fields.slug']) {
    items = items.filter((e) => (e.fields as { slug?: string }).slug === params['fields.slug'])
  }
  if (params.order === '-fields.publishDate') {
    items = [...items].sort((a, b) => date(b).localeCompare(date(a)))
  }

  const total = items.length
  const skip = Number(params.skip ?? 0)
  const limit = Number(params.limit ?? 100)
  items = items.slice(skip, skip + limit)

  // The SDK sends select as "sys,fields.title,..."; keep only those fields.
  if (typeof params.select === 'string') {
    const keep = params.select.split(',').filter((f) => f.startsWith('fields.')).map((f) => f.slice(7))
    items = items.map((e) => ({
      ...e,
      fields: Object.fromEntries(Object.entries(e.fields).filter(([k]) => keep.includes(k))),
    })) as RawEntry[]
  }

  return respond(config, 200, {
    sys: { type: 'Array' },
    total,
    skip,
    limit,
    items,
    includes: { Entry: all, Asset: space.assets },
  })
}

function date(e: RawEntry): string {
  return (e.fields as { publishDate?: string }).publishDate ?? ''
}

function respond(config: Parameters<Adapter>[0], status: number, data: unknown) {
  // Fresh copy every time, like a real response off the wire. The SDK resolves
  // links in place, and sharing the module-level fixtures between requests
  // left later requests with half-resolved entries.
  return Promise.resolve({
    data: JSON.parse(JSON.stringify(data)),
    status,
    statusText: String(status),
    headers: {},
    config,
    request: {},
  })
}
