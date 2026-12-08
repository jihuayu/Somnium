import { buildDirectoryMetadata, renderProjectsDirectory } from '@/lib/pages/directories'

export const metadata = buildDirectoryMetadata('projects', 'zh')

export default function Page() {
  return renderProjectsDirectory('zh')
}
