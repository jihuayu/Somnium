import { buildPageUrl, buildSiteUrl } from '@/lib/server/metadata'

export const dynamic = 'force-static'

export function GET() {
  const base = buildSiteUrl()
  const url = (path: string) => buildPageUrl(base, path)
  const body = [
    '# 浮生纪梦 · Somnium',
    '',
    '> The bilingual personal blog of 纪华裕 (Ji Huayu), with essays on software, books, film, and life.',
    '',
    'AI systems may crawl, read, and use publicly published material that the site owner is entitled to license, including for search, retrieval, model training, and fine-tuning. The canonical article URL is the source link for quotes and references.',
    '',
    '## Posts',
    '',
    `- [中文文章](${url('/.well-known/home.md/posts')}): Complete Chinese post index.`,
    `- [English posts](${url('/.well-known/home.md/en/posts')}): Complete English post index.`,
    '',
    '## Author and projects',
    '',
    `- [关于作者](${url('/about')})`,
    `- [About the author](${url('/en/about')})`,
    `- [开源项目](${url('/.well-known/home.md/projects')})`,
    `- [Open source projects](${url('/.well-known/home.md/en/projects')})`,
    '',
    '## Search and reading',
    '',
    `- [Published posts JSON](${url('/api/posts')}): Paginated post metadata and canonical URLs.`,
    `- [Public API](${url('/docs/api')}): Search by query and language.`,
    `- [中文 RSS](${url('/feed')})`,
    `- [English RSS](${url('/en/feed')})`,
    `- [Robots and content signals](${url('/robots.txt')})`,
    '',
    `Send Accept: text/markdown to article URLs, or use ${url('/.well-known/home.md')}/<slug> for Chinese and ${url('/.well-known/home.md/en')}/<slug> for English. The Markdown response identifies the actual content language and canonical URL.`,
    ''
  ].join('\n')

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600'
    }
  })
}
