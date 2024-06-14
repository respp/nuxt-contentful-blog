import { getPost } from '~/lib/contentful/posts'

export default defineEventHandler(async (event) => {
  const { client, preview } = blogClient(event)
  const post = await getPost(client, getRouterParam(event, 'slug') ?? '')
  if (!post) {
    throw createError({ statusCode: 404, statusMessage: 'Post not found' })
  }
  return { preview, post }
})
