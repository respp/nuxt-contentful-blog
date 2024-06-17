import { documentToHtmlString } from '@contentful/rich-text-html-renderer'
import type { Options } from '@contentful/rich-text-html-renderer'
import { BLOCKS, INLINES } from '@contentful/rich-text-types'
import type { Block, Document, Inline } from '@contentful/rich-text-types'
import { toImage } from './posts'

// What a resolved link target looks like. If the link could not be resolved
// (deleted or unpublished entry) the target is missing or has no fields.
interface Target {
  sys?: { id?: string; contentType?: { sys?: { id?: string } } }
  fields?: Record<string, unknown>
}

const target = (node: Block | Inline): Target | undefined => node.data?.target as Target | undefined
const contentTypeOf = (t: Target | undefined) => t?.sys?.contentType?.sys?.id

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

// Editors paste all kinds of things in the link dialog. Only let through
// web links, mail links and paths on this site.
export function safeHref(uri: unknown): string | null {
  if (typeof uri !== 'string') return null
  const trimmed = uri.trim()
  if (/^(https?:|mailto:)/i.test(trimmed) || /^\/(?!\/)/.test(trimmed) || trimmed.startsWith('#')) {
    return trimmed
  }
  return null
}

// The Images API resizes and converts on the CDN, so the body never ships
// the original upload.
export function contentfulImageSrc(url: string, width: number): string {
  const sep = url.includes('?') ? '&' : '?'
  return `${url}${sep}w=${width}&fm=webp&q=75`
}

const options: Options = {
  renderNode: {
    [INLINES.HYPERLINK]: (node, next) => {
      const href = safeHref(node.data.uri)
      const text = next(node.content)
      if (!href) return text
      const external = /^https?:/i.test(href)
      const extra = external ? ' target="_blank" rel="noopener noreferrer"' : ''
      return `<a href="${escapeHtml(href)}"${extra}>${text}</a>`
    },

    [INLINES.ENTRY_HYPERLINK]: (node, next) => {
      const t = target(node)
      const slug = t?.fields?.slug
      if (contentTypeOf(t) !== 'blogPost' || typeof slug !== 'string') return next(node.content)
      return `<a href="/blog/${encodeURIComponent(slug)}">${next(node.content)}</a>`
    },

    [BLOCKS.EMBEDDED_ASSET]: (node) => {
      const image = toImage(target(node))
      if (!image) return ''
      const src = image.fromContentful ? contentfulImageSrc(image.url, 1200) : image.url
      const size = image.width && image.height ? ` width="${image.width}" height="${image.height}"` : ''
      return `<figure><img src="${escapeHtml(src)}" alt="${escapeHtml(image.alt)}"${size} loading="lazy"></figure>`
    },

    [BLOCKS.EMBEDDED_ENTRY]: (node) => {
      const t = target(node)
      if (contentTypeOf(t) === 'codeBlock' && typeof t?.fields?.code === 'string') {
        const lang = String(t.fields.language ?? 'text').replace(/[^a-z0-9-]/gi, '')
        return `<pre><code class="language-${lang}">${escapeHtml(t.fields.code)}</code></pre>`
      }
      // Unknown or unresolved embeds render nothing instead of a debug span.
      return ''
    },

    [INLINES.EMBEDDED_ENTRY]: () => '',
    [INLINES.ASSET_HYPERLINK]: (node, next) => next(node.content),
  },
}

export function renderRichText(doc: Document | undefined | null): string {
  if (!doc) return ''
  return documentToHtmlString(doc, options)
}
