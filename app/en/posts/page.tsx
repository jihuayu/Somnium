import { buildDirectoryMetadata, renderPostsDirectory } from '@/lib/pages/directories'

export const revalidate = 300
export const metadata = buildDirectoryMetadata('posts', 'en')

export default function Page() {
  return renderPostsDirectory('en')
}
