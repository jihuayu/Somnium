const API_DOCS = `# Public Blog API

The reading and discovery endpoints are public and require no authentication.

- Search published posts with \`GET /api/search?q=...&lang=all&limit=20\`. Use \`lang=zh\` or \`lang=en\` to filter the results. You can also supply a \`tag\`.
- List canonical posts with \`GET /api/posts?lang=all&limit=50&offset=0\`. Use the returned \`nextOffset\` for the next page, and stop when it is \`null\`.
- List tag counts with \`GET /api/tags?lang=all\` or filter by language using the same values.
- Read the [Chinese RSS feed](/feed) or the [English RSS feed](/en/feed).
- List reading and discovery resources in [llms.txt](/llms.txt).

## Machine-readable discovery

- [API catalog](/.well-known/api-catalog)
- [OpenAPI contract](/.well-known/openapi.json)
- [Browser WebMCP tool descriptions](/.well-known/mcp/server-card.json)
`

export const dynamic = 'force-static'

export function GET() {
  return new Response(API_DOCS, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': 'public, max-age=3600'
    }
  })
}
