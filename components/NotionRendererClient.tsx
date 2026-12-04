'use client'

import {
  NotionRenderer as BaseNotionRenderer,
  type NotionRenderModel,
  type NotionRenderOptions
} from '@jihuayu/notion-react/client'
import { FONTS_EN_SERIF, FONTS_MISANS } from '@/consts'
import type { SiteLang } from '@/lib/i18n'

interface NotionRendererClientProps {
  model: NotionRenderModel
  renderOptions: NotionRenderOptions
  lang?: SiteLang
}

export default function NotionRendererClient({ model, renderOptions, lang = 'zh' }: NotionRendererClientProps) {
  const fontStack = lang === 'en' ? FONTS_EN_SERIF : FONTS_MISANS
  return (
    <BaseNotionRenderer
      model={model}
      renderOptions={renderOptions}
      style={{ ['--notion-font-family' as string]: fontStack.join(', ') }}
    />
  )
}