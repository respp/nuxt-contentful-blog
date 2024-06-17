import type { Document } from '@contentful/rich-text-types'
import type { EntryFieldTypes, EntrySkeletonType } from 'contentful'
import type { BlogClient } from './client'
import { renderRichText } from './richText'

type AuthorSkeleton = EntrySkeletonType<{ name: EntryFieldTypes.Symbol }, 'author'>

type BlogPostSkeleton = EntrySkeletonType<
  {
    title: EntryFieldTypes.Symbol
    slug: EntryFieldTypes.Symbol
    excerpt: EntryFieldTypes.Text
    publishDate: EntryFieldTypes.Date
    tags: EntryFieldTypes.Array<EntryFieldTypes.Symbol>
    cover: EntryFieldTypes.AssetLink
    author: EntryFieldTypes.EntryLink<AuthorSkeleton>
    body: EntryFieldTypes.RichText
  },
  'blogPost'
>

export interface Image {
  url: string
  width: number
  height: number
  alt: string
  fromContentful: boolean
}

export interface PostSummary {
  id: string
  slug: string
  title: string
  excerpt: string
  publishDate: string
  tags: string[]
  cover: Image | null
  author: string | null
}

export interface Post extends PostSummary {
  html: string
}

// Loose shapes: after withoutUnresolvableLinks a broken link is simply gone,
// so every linked field can be undefined.
interface AssetLike {
  fields?: {
    title?: string
    description?: string
    file?: { url?: string; details?: { image?: { width?: number; height?: number } } }
  }
}

interface EntryLike {
  sys: { id: string }
  fields: Record<string, unknown>
}

const CONTENT_TYPE = 'blogPost' as const

export async function listPosts(client: BlogClient, opts: { limit?: number } = {}): Promise<PostSummary[]> {
  const res = await client.getEntries<BlogPostSkeleton>({
    content_type: CONTENT_TYPE,
    order: ['-fields.publishDate'],
    // The list never shows the body, no reason to download it.
    select: ['sys', 'fields.title', 'fields.slug', 'fields.excerpt', 'fields.publishDate', 'fields.tags', 'fields.cover', 'fields.author'],
    limit: opts.limit ?? 20,
    include: 1,
  })
  return res.items.map((e) => toSummary(e as unknown as EntryLike))
}

export async function getPost(client: BlogClient, slug: string): Promise<Post | null> {
  const res = await client.getEntries<BlogPostSkeleton>({
    content_type: CONTENT_TYPE,
    'fields.slug': slug,
    limit: 1,
    include: 2,
  })
  const entry = res.items[0] as unknown as EntryLike | undefined
  if (!entry) return null
  return { ...toSummary(entry), html: renderRichText(entry.fields.body as Document | undefined) }
}

export function toSummary(entry: EntryLike): PostSummary {
  const f = entry.fields
  const author = f.author as EntryLike | undefined
  return {
    id: entry.sys.id,
    slug: String(f.slug ?? ''),
    title: String(f.title ?? ''),
    excerpt: String(f.excerpt ?? ''),
    publishDate: String(f.publishDate ?? ''),
    tags: Array.isArray(f.tags) ? (f.tags as string[]) : [],
    cover: toImage(f.cover as AssetLike | undefined, String(f.title ?? '')),
    author: typeof author?.fields?.name === 'string' ? author.fields.name : null,
  }
}

export function toImage(asset: AssetLike | undefined, fallbackAlt = ''): Image | null {
  const file = asset?.fields?.file
  if (!file?.url) return null
  // The API sends protocol-relative urls ("//images.ctfassets.net/...").
  const url = file.url.startsWith('//') ? `https:${file.url}` : file.url
  return {
    url,
    width: file.details?.image?.width ?? 0,
    height: file.details?.image?.height ?? 0,
    alt: asset?.fields?.description || asset?.fields?.title || fallbackAlt,
    fromContentful: url.startsWith('https://images.ctfassets.net/'),
  }
}
