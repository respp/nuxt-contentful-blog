import { describe, expect, it } from 'vitest'
import { BLOCKS, INLINES } from '@contentful/rich-text-types'
import type { Document } from '@contentful/rich-text-types'
import { getPost } from '../lib/contentful/posts'
import { renderRichText, safeHref } from '../lib/contentful/richText'
import { recordingClient } from './helpers'

const text = (value: string) => ({ nodeType: 'text', value, marks: [], data: {} })
const doc = (...content: unknown[]) => ({ nodeType: BLOCKS.DOCUMENT, data: {}, content }) as unknown as Document
const para = (...content: unknown[]) => ({ nodeType: BLOCKS.PARAGRAPH, data: {}, content })

describe('renderRichText with a resolved entry', () => {
  it('renders links, embeds and code from the fixture post', async () => {
    const { client } = recordingClient()
    const html = (await getPost(client, 'rendering-rich-text'))!.html

    expect(html).toContain(
      '<a href="https://www.contentful.com/developers/docs/concepts/rich-text/" target="_blank" rel="noopener noreferrer">rich text docs</a>',
    )
    // entry-hyperlink to another post becomes an internal route
    expect(html).toContain('<a href="/blog/caching-contentful-responses">the caching one</a>')
    expect(html).toContain('<img src="/fixtures/cover-2.svg" alt="Images cover" width="1200" height="630"')
    // code is escaped, not injected
    expect(html).toContain('<pre><code class="language-ts">')
    expect(html).toContain('posts.items.length &lt; 10 &amp;&amp; &#39;few posts&#39;')
    // the embed that points to a deleted entry leaves nothing behind
    expect(html).not.toContain('<span>type:')
    expect(html).not.toContain('<div>')
  })
})

describe('renderRichText edge cases', () => {
  it('drops javascript: links but keeps their text', () => {
    const html = renderRichText(
      doc(para({ nodeType: INLINES.HYPERLINK, data: { uri: 'javascript:alert(1)' }, content: [text('click')] })),
    )
    expect(html).toBe('<p>click</p>')
  })

  it('escapes quotes in hrefs', () => {
    const html = renderRichText(
      doc(para({ nodeType: INLINES.HYPERLINK, data: { uri: '/a" onclick="x' }, content: [text('x')] })),
    )
    expect(html).toBe('<p><a href="/a&quot; onclick=&quot;x">x</a></p>')
  })

  it('asks the Images API for a resized webp', () => {
    const html = renderRichText(
      doc({
        nodeType: BLOCKS.EMBEDDED_ASSET,
        content: [],
        data: {
          target: {
            sys: { id: 'a1', type: 'Asset' },
            fields: { title: 'diagram', file: { url: '//images.ctfassets.net/s/a1/h/diagram.png' } },
          },
        },
      }),
    )
    expect(html).toBe(
      '<figure><img src="https://images.ctfassets.net/s/a1/h/diagram.png?w=1200&amp;fm=webp&amp;q=75" alt="diagram" loading="lazy"></figure>',
    )
  })

  it('skips entry links to things that are not posts', () => {
    const html = renderRichText(
      doc(
        para({
          nodeType: INLINES.ENTRY_HYPERLINK,
          data: { target: { sys: { id: 'x', contentType: { sys: { id: 'author' } } }, fields: { name: 'R' } } },
          content: [text('someone')],
        }),
      ),
    )
    expect(html).toBe('<p>someone</p>')
  })

  it('renders nothing for an empty body', () => {
    expect(renderRichText(null)).toBe('')
  })
})

describe('safeHref', () => {
  it.each([
    ['https://example.com', 'https://example.com'],
    ['mailto:a@b.c', 'mailto:a@b.c'],
    ['/blog/x', '/blog/x'],
    ['#top', '#top'],
    ['//evil.example', null],
    ['javascript:alert(1)', null],
    [' JavaScript:alert(1)', null],
    ['data:text/html,hi', null],
    [42, null],
  ])('%s -> %s', (input, expected) => {
    expect(safeHref(input)).toBe(expected)
  })
})
