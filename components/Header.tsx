import Link from 'next/link'
import Image from 'next/image'
import { getArticleContentMaxWidthClass } from '@/consts'
import HeaderBehavior from '@/components/HeaderBehavior'
import LanguageSwitcher, { type LanguageSwitchProps } from '@/components/LanguageSwitcher'

interface NavLocale {
  INDEX: string
  TOPICS: string
  ABOUT: string
  RSS: string
  SEARCH: string
}

interface NavBarProps {
  path: string
  aboutPath: string
  feedPath: string
  searchPath: string
  showAbout: boolean
  locale: NavLocale
  langSwitch?: LanguageSwitchProps
}

const NavBar = ({
  path,
  aboutPath,
  feedPath,
  searchPath,
  showAbout,
  locale,
  langSwitch
}: NavBarProps) => {
  const links = [
    { id: 0, name: locale.INDEX, to: path || '/', show: true },
    { id: 4, name: locale.TOPICS, to: (path === '/' ? '' : path) + '/topics', show: true },
    { id: 1, name: locale.ABOUT, to: aboutPath, show: showAbout },
    { id: 2, name: locale.RSS, to: feedPath, show: true, external: true },
    { id: 3, name: locale.SEARCH, to: searchPath, show: true }
  ]

  return (
    <div className="header-nav-wrap flex-shrink-0 md:self-end">
      <ul className="header-nav-list flex flex-row items-end">
        {links.map(
          link =>
            link.show && (
              <li
                key={link.id}
                className="block ml-4 nav"
              >
                <Link
                  href={link.to}
                  target={link.external ? '_blank' : undefined}
                  className="text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100 transition-colors duration-150 ease-out"
                >
                  {link.name}
                </Link>
              </li>
            )
        )}
        {langSwitch && (
          <li className="block ml-4 nav">
            <LanguageSwitcher {...langSwitch} />
          </li>
        )}
      </ul>
    </div>
  )
}

interface HeaderProps {
  archive?: boolean
  navBarTitle?: string | null
  fullWidth?: boolean
  siteTitle: string
  siteDescription: string
  path: string
  aboutPath?: string
  feedPath?: string
  searchPath?: string
  showAbout: boolean
  autoCollapsedNavBar: boolean
  navLocale: NavLocale
  langSwitch?: LanguageSwitchProps
  htmlLang?: string
}

interface HeaderNameProps {
  siteTitle: string
  siteDescription: string
  postTitle?: string | null
}

function HeaderName({ siteTitle, siteDescription, postTitle }: HeaderNameProps) {
  return (
    <p
      id="header-title"
      className={`header-name ${!postTitle ? 'header-name-no-post-title' : ''} font-medium text-stone-900 dark:text-stone-100 capture-pointer-events grid-rows-1 grid-cols-1 items-end leading-none`}
    >
      {postTitle && <span className="post-title row-start-1 col-start-1 tracking-tight">{postTitle}</span>}
      <span className="row-start-1 col-start-1">
        <span className="site-title tracking-tight">{siteTitle}</span>
        <span className="site-description ml-2 text-xs font-normal text-stone-400 dark:text-stone-500">{siteDescription}</span>
      </span>
    </p>
  )
}

export default function Header({
  archive,
  navBarTitle,
  fullWidth,
  siteTitle,
  siteDescription,
  path,
  aboutPath = '/about',
  feedPath = '/feed',
  searchPath = '/search',
  showAbout,
  autoCollapsedNavBar,
  navLocale,
  langSwitch,
  htmlLang
}: HeaderProps) {
  const contentWidthClass = getArticleContentMaxWidthClass(fullWidth, htmlLang)

  const navigation = (
    <NavBar
      path={path}
      aboutPath={aboutPath}
      feedPath={feedPath}
      searchPath={searchPath}
      showAbout={showAbout}
      locale={navLocale}
      langSwitch={langSwitch}
    />
  )

  if (archive) {
    return (
      <header className="archive-masthead">
        <HeaderBehavior useSticky={false} htmlLang={htmlLang} />
        <Link href={path || '/'} className="flex items-center gap-3">
          <Image src="/homepage-logo.png" width={40} height={40} alt="" />
          <span><strong className="font-medium">{siteTitle}</strong>
            <span className="block text-stone-600 dark:text-stone-400">{siteDescription}</span>
          </span>
        </Link>
        <nav>{navigation}</nav>
      </header>
    )
  }

  return (
    <>
      <HeaderBehavior useSticky={!autoCollapsedNavBar} fullWidth={fullWidth} htmlLang={htmlLang} />
      <div className="observer-element h-4 md:h-12" id="header-sentinel" />
      <div
        className={`sticky-nav group m-auto w-full h-6 flex flex-row justify-between items-center md:items-end mb-1 md:mb-6 py-8 px-4 ${contentWidthClass}`}
        id="sticky-nav"
      >
        <svg
          viewBox="0 0 24 24"
          className="caret w-6 h-6 absolute inset-x-0 bottom-0 mx-auto pointer-events-none opacity-30 group-hover:opacity-100 transition duration-100"
        >
          <path
            d="M12 10.828l-4.95 4.95-1.414-1.414L12 8l6.364 6.364-1.414 1.414z"
            className="fill-black dark:fill-white"
          />
        </svg>
        <div className="header-main flex items-center md:items-end gap-2">
          <Link href={path || '/'} aria-label={siteTitle} className="header-icon-link flex items-center md:items-end justify-center shrink-0 leading-none transition-transform duration-500">
            <Image
              src="/homepage-logo.png"
              width={26}
              height={26}
              alt=""
              aria-hidden
              className="block header-icon"
            />
          </Link>
          <HeaderName
            siteTitle={siteTitle}
            siteDescription={siteDescription}
            postTitle={navBarTitle}
          />
        </div>
        {navigation}
      </div>
    </>
  )
}
