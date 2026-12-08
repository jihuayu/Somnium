import {
  type LinkPreviewMap,
  type NotionRenderOptions,
} from '@jihuayu/notion-react'
import BaseNotionRenderer from '@/packages/notion-react/src/components/NotionRenderer'
import type { NotionDocument, PageHrefMap, PagePreviewMap } from '@jihuayu/notion-type'
import { prepareNotionRenderModel } from '@jihuayu/notion-react/prepare'
import { getDictionary, type SiteLang } from '@/lib/i18n'
import { config } from '@/lib/server/config'
import { resolvePageHref } from '@/lib/notion/pageLinkMap'
import { highlightCodeToHtml } from '@/lib/server/shiki'
import { getLinkPreview } from '@/lib/server/linkPreview'
import { FONTS_EN_SERIF, FONTS_MISANS } from '@/consts'
import LazyLinkPreviewCard from '@/components/LazyLinkPreviewCard'

interface NotionRendererProps {
  document: NotionDocument | null
  linkPreviewMap?: LinkPreviewMap
  pageLinkMap?: PageHrefMap
  pagePreviewMap?: PagePreviewMap
  lang?: SiteLang
  className?: string
}

function buildRenderOptions(lang: SiteLang = 'zh'): NotionRenderOptions {
  const dict = getDictionary(lang)
  const notionDateMention = config.notionDateMention || {
    display: 'relative',
    includeTime: 'always',
    absoluteDateFormat: dict.dateMention.absoluteDateFormat,
    absoluteDateTimeFormat: dict.dateMention.absoluteDateTimeFormat,
    relativeStyle: 'short'
  }

  return {
    locale: lang === 'en' ? dict.localeCode : (config.lang || dict.localeCode),
    timeZone: config.timezone,
    dateMention: {
      displayMode: notionDateMention.display,
      includeTime: notionDateMention.includeTime,
      absoluteDateFormat: lang === 'en' ? dict.dateMention.absoluteDateFormat : notionDateMention.absoluteDateFormat,
      absoluteDateTimeFormat: lang === 'en' ? dict.dateMention.absoluteDateTimeFormat : notionDateMention.absoluteDateTimeFormat,
      relativeStyle: notionDateMention.relativeStyle
    }
  }
}

export default async function NotionRenderer({
  document,
  linkPreviewMap = {},
  pageLinkMap = {},
  pagePreviewMap = {},
  lang = 'zh',
  className
}: NotionRendererProps) {
  const model = await prepareNotionRenderModel(document, {
    highlightCode: async (source, language) => {
      const highlighted = await highlightCodeToHtml(source, language)
      return {
        html: highlighted.html,
        displayLanguage: highlighted.displayLanguage
      }
    },
    resolveLinkPreview: url => getLinkPreview(url),
    resolvePageHref: id => resolvePageHref(id, pageLinkMap),
    initialLinkPreviewMap: linkPreviewMap,
    initialPageHrefMap: pageLinkMap,
    initialPagePreviewMap: pagePreviewMap
  })

  if (!model) return null

  const fontStack = lang === 'en' ? FONTS_EN_SERIF : FONTS_MISANS

  return (
    <BaseNotionRenderer
      model={model}
      className={className}
      components={{
        leaves: {
          LinkPreviewCard: LazyLinkPreviewCard
        }
      }}
      renderOptions={buildRenderOptions(lang)}
      style={{ ['--notion-font-family' as string]: fontStack.join(', ') }}
    />
  )
}
