import Link from 'next/link'
import Image from 'next/image'
import { getArticleContentMaxWidthClass } from '@/consts'
import HeaderBehavior from '@/components/HeaderBehavior'
import LanguageSwitcher, { type LanguageSwitchProps } from '@/components/LanguageSwitcher'
import type { SiteDictionary } from '@/lib/i18n'

interface HeaderProps {
  archive?: boolean
  navBarTitle?: string | null
  fullWidth?: boolean
  siteTitle: string
  siteDescription: string
  path: string
  aboutPath: string
  feedPath: string
  searchPath: string
  showAbout: boolean
  autoCollapsedNavBar: boolean
  navLocale: SiteDictionary['nav']
  langSwitch?: LanguageSwitchProps
  htmlLang?: string
}

export default function Header({
  archive, navBarTitle, fullWidth, siteTitle, siteDescription, path, aboutPath,
  feedPath, searchPath, showAbout, autoCollapsedNavBar, navLocale, langSwitch, htmlLang
}: HeaderProps) {
  const contentWidthClass = getArticleContentMaxWidthClass(fullWidth, htmlLang)
  const links = [
    { name: navLocale.INDEX, to: path },
    { name: navLocale.TOPICS, to: (path === '/' ? '' : path) + '/topics' },
    ...(showAbout ? [{ name: navLocale.ABOUT, to: aboutPath }] : []),
    { name: navLocale.RSS, to: feedPath, external: true },
    { name: navLocale.SEARCH, to: searchPath }
  ]
  const sticky = !archive && !autoCollapsedNavBar
  return (
    <>
      <HeaderBehavior useSticky={sticky} fullWidth={fullWidth} htmlLang={htmlLang} />
      <div className="masthead-space" id="header-sentinel" />
      <header id="sticky-nav" className={`site-masthead w-full mx-auto px-4 ${contentWidthClass} ${sticky ? 'sticky-nav' : ''}`}>
        <div className="masthead-main">
          <Link href={path} className="masthead-brand" aria-label={siteTitle}>
            <Image src="/homepage-logo.png" width={40} height={40} alt="" />
            <span className="masthead-name">
              <strong className="font-medium">{siteTitle}</strong>
              <span className="masthead-description">{siteDescription}</span>
            </span>
          </Link>
          {navBarTitle && <a href="#top" className="masthead-post" id="header-title">{navBarTitle}</a>}
        </div>
        <nav>
          <ul className="header-nav-list">
            {links.map(link => (
              <li key={link.to}>
                <Link href={link.to} target={link.external ? '_blank' : undefined}>{link.name}</Link>
              </li>
            ))}
            {langSwitch && <li><LanguageSwitcher {...langSwitch} /></li>}
          </ul>
        </nav>
      </header>
    </>
  )
}
