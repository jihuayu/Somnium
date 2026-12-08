import SiteDocument, { buildRootMetadata } from '@/components/SiteDocument'

export const metadata = buildRootMetadata('en')

export default function Layout({ children }: { children: React.ReactNode }) {
  return <SiteDocument lang="en">{children}</SiteDocument>
}
