import { describe, expect, it } from 'vitest'
import { getPost, listPosts, toImage } from '../lib/contentful/posts'
import { recordingClient } from './helpers'

describe('listPosts', () => {
  it('returns published posts, newest first', async () => {
    const { client } = recordingClient()
    const posts = await listPosts(client)
    expect(posts.map((p) => p.slug)).toEqual([
      'rendering-rich-text',
      'caching-contentful-responses',
      'images-from-the-cdn',
    ])
  })

  it('asks the delivery api for the list fields only', async () => {
    const { client, calls } = recordingClient()
    await listPosts(client, { limit: 5 })
    expect(calls).toHaveLength(1)
    expect(calls[0].url).toContain('cdn.contentful.com')
    expect(calls[0].params).toMatchObject({
      content_type: 'blogPost',
      order: '-fields.publishDate',
      limit: 5,
      include: 1,
    })
    expect(String(calls[0].params.select).split(',')).not.toContain('fields.body')
  })

  it('maps linked cover and author, and survives broken links', async () => {
    const { client } = recordingClient()
    const posts = await listPosts(client)
    const bySlug = Object.fromEntries(posts.map((p) => [p.slug, p]))

    expect(bySlug['rendering-rich-text'].author).toBe('Renzo Barcos')
    expect(bySlug['rendering-rich-text'].cover).toMatchObject({
      url: '/fixtures/cover-1.svg',
      width: 1200,
      alt: 'Blocks of text on a grid',
    })
    // No cover field at all.
    expect(bySlug['caching-contentful-responses'].cover).toBeNull()
    // Author link points to an entry that is not in the space.
    expect(bySlug['images-from-the-cdn'].author).toBeNull()
  })

  it('gives the same answer on repeated calls', async () => {
    // The SDK resolves links in place; this used to break the second request.
    const { client } = recordingClient()
    const first = await listPosts(client)
    const second = await listPosts(client)
    expect(second).toEqual(first)
  })
})

describe('getPost', () => {
  it('returns the post with its body rendered', async () => {
    const { client, calls } = recordingClient()
    const post = await getPost(client, 'rendering-rich-text')
    expect(post?.title).toBe('Rendering rich text on the server')
    expect(post?.html).toContain('<h2>Links</h2>')
    expect(calls[0].params).toMatchObject({ 'fields.slug': 'rendering-rich-text', limit: 1, include: 2 })
  })

  it('returns null for an unknown slug', async () => {
    const { client } = recordingClient()
    expect(await getPost(client, 'nope')).toBeNull()
  })

  it('only finds drafts through the preview api', async () => {
    const delivery = recordingClient(false)
    const preview = recordingClient(true)

    expect(await getPost(delivery.client, 'preview-mode')).toBeNull()
    const draft = await getPost(preview.client, 'preview-mode')
    expect(draft?.title).toBe('Preview mode with draft entries')
    expect(preview.calls[0].url).toContain('preview.contentful.com')
  })
})

describe('toImage', () => {
  it('turns protocol-relative CDN urls into https', () => {
    const image = toImage({
      fields: {
        title: 'Cover',
        file: { url: '//images.ctfassets.net/abc/123/xyz/cover.jpg', details: { image: { width: 800, height: 400 } } },
      },
    })
    expect(image).toEqual({
      url: 'https://images.ctfassets.net/abc/123/xyz/cover.jpg',
      width: 800,
      height: 400,
      alt: 'Cover',
      fromContentful: true,
    })
  })

  it('returns null when the asset has no file', () => {
    expect(toImage(undefined)).toBeNull()
    expect(toImage({ fields: { title: 'processing' } })).toBeNull()
  })
})
