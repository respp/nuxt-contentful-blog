import { listPosts } from '~/lib/contentful/posts'

export default defineEventHandler(async (event) => {
  const { client, preview } = blogClient(event)
  return { preview, posts: await listPosts(client) }
})
