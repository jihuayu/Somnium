import assert from 'node:assert/strict'
import test from 'node:test'
import { byYear, readingPaths, readingPosition } from '../lib/reading'
import type { PostData } from '../lib/notion/filterPublishedPosts'

function post(slug: string, date = 0): PostData {
  return {
    id: slug, slug, title: slug, date, tags: [], summary: '', type: ['Post'],
    formats: [], status: ['Published'], fullWidth: false
  }
}

test('archive uses the site timezone for sorting and grouping at midnight', () => {
  const midnight = Date.parse('2025-12-31T16:00:00Z')
  const input = [post('old', midnight - 1), post('new', midnight)]
  const { groups, dates } = byYear(input, 'Asia/Shanghai')
  assert.deepEqual([...groups.keys()], ['2026', '2025'])
  assert.equal(dates.get('new'), '2026-01-01')
  assert.equal(dates.get('old'), '2025-12-31')
  assert.equal(input[0].id, 'old')
})

test('curated order skips unavailable posts, pages and empty paths', () => {
  const posts = [
    post('the-last-romance'), post('personal-software-development'),
    { ...post('never-perfect'), type: ['Page'] }, post('unlisted')
  ]
  const paths = readingPaths(posts, 'en')
  assert.equal(paths.length, 1)
  assert.equal(paths[0].title, 'Building software solo')
  assert.deepEqual(paths[0].posts, [posts[1], posts[0]])
  assert.deepEqual(readingPaths([], 'zh'), [])
})

test('filtered searches keep the position in the full reading path', () => {
  const first = post('personal-software-development')
  const last = post('the-last-romance')
  const [path] = readingPaths([last, first], 'zh')
  assert.deepEqual(readingPosition(path, { ...last }), {
    title: '一个人做软件', position: 2, count: 2, previous: first.title, next: undefined
  })
  assert.equal(readingPosition(path, post('unlisted')), undefined)
})
