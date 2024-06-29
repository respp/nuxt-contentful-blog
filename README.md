# nuxt-contentful-blog

A small Nuxt 3 blog that reads its posts from Contentful. Pages are server-rendered, the rich text body is turned into HTML on the server, covers go through Nuxt Image, and there is a preview mode that shows draft entries.

It runs without a Contentful account: if no space id is set, the real `contentful` SDK talks to local fixtures through an axios adapter, so link resolution and all the mapping code run the same way they would against the real API.

Stack: Nuxt 3, Contentful JS SDK, `@contentful/rich-text-html-renderer`, Nuxt Image, Tailwind CSS, Pinia, Vitest.

## Run it

```sh
npm install
npm run dev          # http://localhost:3000, fixtures mode
npm test             # vitest, no network
npm run typecheck
npm run build
```

Against a real space, set these before `npm run dev` or `node .output/server/index.mjs`:

```sh
NUXT_CONTENTFUL_SPACE_ID=...
NUXT_CONTENTFUL_ENVIRONMENT=master
NUXT_CONTENTFUL_DELIVERY_TOKEN=...
NUXT_CONTENTFUL_PREVIEW_TOKEN=...
NUXT_CONTENTFUL_PREVIEW_SECRET=...   # enables /?preview=<secret>
```

The space needs a `blogPost` content type (`title`, `slug`, `excerpt`, `publishDate`, `tags`, `cover`, `author`, `body` as rich text), an `author` type with `name`, and optionally a `codeBlock` type (`language`, `code`) to embed in the body. `fixtures/space.json` has examples of all three.

In fixtures mode the preview secret still has to be set to see the draft post, for example `NUXT_CONTENTFUL_PREVIEW_SECRET=dev npm run dev` and then open `/?preview=dev`.

## How it is put together

```
lib/contentful/client.ts          createClient with delivery or preview host, fixtures when no space
lib/contentful/fixtureAdapter.ts  fake /entries endpoint (content_type, slug, order, select, limit)
lib/contentful/posts.ts           queries and entry -> PostSummary/Post mapping
lib/contentful/richText.ts        rich text -> HTML with our own node renderers
server/api/posts/                 GET /api/posts and /api/posts/:slug
pages/                            list with tag filter, post page
stores/posts.ts                   Pinia store for the list and the active tag
```

## Design decisions

- **Contentful is only called from the server.** The pages call `/api/posts`, and the tokens stay in server-only runtime config. The browser never sees a delivery or preview token.
- **Preview is opt-in per request.** `?preview=<secret>` switches the client to `preview.contentful.com` with the preview token. Preview responses send `cache-control: private, no-store`; published ones send `public, s-maxage=60, stale-while-revalidate=600`.
- **Broken links don't break pages.** The client uses `withoutUnresolvableLinks`, and every linked field (author, cover, embeds) is treated as optional. A post whose author was deleted renders without an author, and an embed pointing to a deleted entry renders nothing instead of the renderer's default debug `<span>`.
- **Rich text is rendered with explicit node renderers.** Hyperlinks only allow `http(s):`, `mailto:`, site paths and anchors (a `javascript:` link becomes plain text). Entry hyperlinks to other posts become `/blog/<slug>`. Embedded code blocks are escaped. Embedded images on the Contentful CDN are requested resized as webp.
- **The list query uses `select`** so the post list doesn't download every body.
- **Fixtures answer like the API, with a fresh copy each time.** The SDK resolves links in place, and sharing one object between requests broke the second request (there is a test for it).
- `contentful` is listed in `build.transpile` because its node build is minified CommonJS and its named exports are not visible to Node's ESM loader otherwise.

## Tests

30 Vitest tests, all offline: query params sent to the API (host, `select`, `order`, `include`), mapping of linked authors and covers including broken links, drafts only visible through the preview host, the repeated-request regression, rich text output (link sanitizing, escaping, entry links, CDN image params, skipped embeds), token checks in the client, and the Pinia store's tag filter. CI runs typecheck, tests and `nuxt build` on every push.

## Not done

Only tested against the fixtures, not a live space; no webhook revalidation, pagination or browser (e2e) tests yet.

## License

MIT
