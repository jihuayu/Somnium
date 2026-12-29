import cn from 'classnames'
import type { ReactNode } from 'react'
import Header from '@/components/Header'
import FooterServer from '@/components/FooterServer'
import { getArticleContentMaxWidthClass } from '@/consts'
import { buildLangPath, getDictionary, getOppositeLang, type SiteLang } from '@/lib/i18n'
import { config } from '@/lib/server/config'

interface ContainerServerProps {
  children: ReactNode
  layout?: string
  fullWidth?: boolean
  title?: string
  lang?: SiteLang
  switchPath?: string
  hasTranslation?: boolean
}

export default async function ContainerServer({
  children,
  layout,
  fullWidth,
  title,
  lang = 'zh',
  switchPath = '/',
  hasTranslation = true
}: ContainerServerProps) {
  const dict = getDictionary(lang)
  const targetLang = getOppositeLang(lang)
  const basePath = config.path || ''
  const siteTitle = lang === 'en' ? dict.site.title : (config.title || dict.site.title)
  const siteDescription = lang === 'en' ? dict.site.description : (config.description || dict.site.description)
  const homePath = buildLangPath(lang, '/', basePath)
  const lifePath = buildLangPath('zh', '/life', basePath)
  const aboutPath = buildLangPath(lang, '/about', basePath)
  const feedPath = buildLangPath(lang, '/feed', basePath)
  const searchPath = buildLangPath(lang, '/search', basePath)
  const targetHref = buildLangPath(targetLang, switchPath, basePath)
  const fallbackHomeHref = buildLangPath(targetLang, '/', basePath)
  const contentWidthClass = getArticleContentMaxWidthClass(fullWidth, lang)

  return (
    <div id="top" lang={dict.htmlLang}>
      <script
        dangerouslySetInnerHTML={{
          __html: `document.documentElement.lang=${JSON.stringify(dict.htmlLang)};`
        }}
      />
      <div className={`wrapper ${layout === 'archive' ? 'archive-shell' : ''} ${config.font === 'serif' ? 'font-serif' : 'font-sans'}`}>
        <Header
          navBarTitle={layout === 'blog' ? title || siteTitle : null}
          fullWidth={fullWidth}
          siteTitle={siteTitle}
          siteDescription={siteDescription}
          path={homePath}
          lifePath={lifePath}
          aboutPath={aboutPath}
          feedPath={feedPath}
          searchPath={searchPath}
          showAbout={config.showAbout}
          autoCollapsedNavBar={config.autoCollapsedNavBar}
          navLocale={dict.nav}
          htmlLang={dict.htmlLang}
          langSwitch={{
            label: dict.nav.SWITCH_LANG,
            ariaLabel: dict.nav.SWITCH_LANG_LABEL,
            href: targetHref,
            hasTranslation,
            untranslatedNotice: dict.nav.UNTRANSLATED_NOTICE,
            untranslatedHomeCta: dict.nav.UNTRANSLATED_HOME_CTA,
            fallbackHomeHref
          }}
        />
        <main
          className={cn(
            'flex-grow',
            layout !== 'blog' && ['self-center w-full px-4', contentWidthClass]
          )}
        >
          {children}
        </main>
        <FooterServer fullWidth={fullWidth} lang={lang} />
      </div>
    </div>
  )
}
