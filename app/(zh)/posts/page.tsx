import { buildDirectoryMetadata, renderPostsDirectory } from '@/lib/pages/directories'

export const revalidate = 300
export const metadata = buildDirectoryMetadata('posts', 'zh')

export default function Page() {
  return renderPostsDirectory('zh')
}
