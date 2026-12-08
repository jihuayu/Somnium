import { buildDirectoryMetadata, renderProjectsDirectory } from '@/lib/pages/directories'

export const metadata = buildDirectoryMetadata('projects', 'en')

export default function Page() {
  return renderProjectsDirectory('en')
}
