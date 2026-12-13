import type { SiteLang } from '@/lib/i18n'
import type { PostData } from '@/lib/notion/filterPublishedPosts'

// Order is editorial. A post may belong to multiple reading paths.
const collections = [
  {
    id: 'software', zh: '一个人做软件', en: 'Building software solo',
    slugs: ['personal-software-development', 'personal-software-update-261014', 'never-perfect', 'the-last-romance']
  },
  {
    id: 'writing', zh: '写作与博客', en: 'Writing online',
    slugs: ['20260227-blog-tech-update-repo', 'some-qwkjhs', '12-blog-flag']
  },
  {
    id: 'films', zh: '看过的电影', en: 'Films',
    slugs: ['re-straume', 'project-hail-mary-repo', 'grasping-the-flame-of-hope-without-optimism', 'repo-the-world-of-love']
  },
  {
    id: 'books', zh: '书与阅读', en: 'Books and reading',
    slugs: ['am-i-need-book', 're-the-goddess-of-curry', 'mistook-a-metaphysics-workshop-for-a-book-club']
  }
]

export function readingPaths(posts: PostData[], lang: SiteLang) {
  const available = new Map(posts.filter(p => p.type[0] === 'Post').map(p => [p.slug, p]))
  return collections.map(({ id, slugs, ...labels }) => ({
    id, title: labels[lang],
    posts: slugs.flatMap(slug => available.get(slug) ?? [])
  })).filter(group => group.posts.length > 0)
}

export function byYear(posts: PostData[], timeZone?: string) {
  const date = new Intl.DateTimeFormat('sv-SE', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit'
  })
  const groups = new Map<string, PostData[]>()
  const dates = new Map<string, string>()
  for (const post of [...posts].sort((a, b) => b.date - a.date)) {
    const iso = date.format(post.date)
    dates.set(post.id, iso)
    const year = iso.slice(0, 4)
    if (!groups.has(year)) groups.set(year, [])
    groups.get(year)!.push(post)
  }
  return { dates, groups }
}

// Only pass the public reading position to search, not the full collection.
export function readingPosition(path: ReturnType<typeof readingPaths>[number], post: PostData) {
  const index = path.posts.findIndex(p => p.slug === post.slug)
  if (index < 0) return undefined
  return {
    title: path.title,
    position: index + 1,
    count: path.posts.length,
    next: path.posts[index + 1]?.title,
    previous: path.posts[index - 1]?.title
  }
}
