import SiteDocument, { buildRootMetadata } from '@/components/SiteDocument'

export const metadata = buildRootMetadata('zh')

export default function Layout({ children }: { children: React.ReactNode }) {
  return <SiteDocument lang="zh">{children}</SiteDocument>
}
