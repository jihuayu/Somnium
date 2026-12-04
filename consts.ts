// Notion-like sans-serif stack (system first, no heavy custom webfont bias).
export const FONTS_SANS = [
  'var(--font-ibm-plex-sans)',
  'ui-sans-serif',
  'system-ui',
  '-apple-system',
  'BlinkMacSystemFont',
  '"Segoe UI Variable Display"',
  '"Segoe UI"',
  'Helvetica',
  '"PingFang SC"',
  '"Hiragino Sans GB"',
  '"Noto Sans CJK SC"',
  '"Source Han Sans SC"',
  '"Microsoft YaHei"',
  'Arial',
  '"Apple Color Emoji"',
  '"Segoe UI Emoji"',
  '"Segoe UI Symbol"',
  'sans-serif'
]

// Notion-like serif stack with Source Serif 4 prioritized ahead of Noto Serif SC.
export const FONTS_SERIF = [
  'var(--font-source-serif-4)',
  '"Source Serif 4"',
  'var(--font-noto-serif-sc)',
  '"Source Serif"',
  '"Lyon-Text"',
  'ui-serif',
  'Georgia',
  '"Times New Roman"',
  '"Songti SC"',
  '"Noto Serif SC"',
  '"Noto Serif CJK SC"',
  '"Source Han Serif SC"',
  'serif'
]

// Chinese reading stack.
export const FONTS_MISANS = [
  'var(--font-ibm-plex-sans)',
  '"PingFang SC"',
  '"Microsoft YaHei"',
  '"Hiragino Sans GB"',
  '"Noto Sans CJK SC"',
  '"Source Han Sans SC"',
  'ui-sans-serif',
  'system-ui',
  '-apple-system',
  '"Segoe UI"',
  'Arial',
  'sans-serif'
]

// English reading stack prioritizing Latin fonts ahead of CJK fallbacks.
export const FONTS_EN_SANS = [
  'var(--font-ibm-plex-sans)',
  'ui-sans-serif',
  'system-ui',
  '-apple-system',
  'BlinkMacSystemFont',
  '"Segoe UI"',
  'Helvetica',
  'Arial',
  '"PingFang SC"',
  '"Microsoft YaHei"',
  '"Noto Sans CJK SC"',
  '"Source Han Sans SC"',
  'sans-serif'
]

// English literary serif reading stack (Source Serif 4 regular & italic first, with CJK serif fallbacks).
export const FONTS_EN_SERIF = [
  'var(--font-source-serif-4)',
  '"Source Serif 4"',
  '"Source Serif"',
  '"Iowan Old Style"',
  'Charter',
  'Georgia',
  'ui-serif',
  'var(--font-noto-serif-sc)',
  '"Songti SC"',
  '"Noto Serif SC"',
  '"Source Han Serif SC"',
  'serif'
]

// Tailwind max-width class used by Chinese article content containers (~42 CJK chars/line).
export const ARTICLE_CONTENT_MAX_WIDTH_CLASS = 'max-w-[50.6rem]'
// Tailwind max-width class used by English article content containers (~66 Latin chars/line).
export const ARTICLE_EN_CONTENT_MAX_WIDTH_CLASS = 'max-w-[44rem]'
// Tailwind max-width class used by Notion wide-page article containers.
export const ARTICLE_WIDE_CONTENT_MAX_WIDTH_CLASS = 'max-w-[60rem]'
// Half of the Chinese article content width, in rem, used to compute TOC horizontal anchor.
export const ARTICLE_CONTENT_HALF_WIDTH_REM = 25.3
// Half of the English article content width, in rem, used to compute TOC horizontal anchor.
export const ARTICLE_EN_CONTENT_HALF_WIDTH_REM = 22
// Horizontal gap between article content and TOC, in rem.
export const ARTICLE_TOC_GAP_REM = -1
// TOC panel width in pixels.
export const ARTICLE_TOC_WIDTH_PX = 260
// Computed left offset that positions TOC to the right side of centered article content.
export const ARTICLE_TOC_LEFT = `calc(50% + ${ARTICLE_CONTENT_HALF_WIDTH_REM + ARTICLE_TOC_GAP_REM}rem)`
export const ARTICLE_EN_TOC_LEFT = `calc(50% + ${ARTICLE_EN_CONTENT_HALF_WIDTH_REM}rem)`
// Distance from viewport top to TOC panel, in pixels.
export const ARTICLE_TOC_TOP_PX = 72
// Bottom safe space for TOC panel, in pixels.
export const ARTICLE_TOC_BOTTOM_PX = 24
// Maximum TOC panel height inside viewport after top/bottom offsets are applied.
export const ARTICLE_TOC_MAX_HEIGHT = `calc(100vh - ${ARTICLE_TOC_TOP_PX + ARTICLE_TOC_BOTTOM_PX}px)`

export function getArticleContentMaxWidthClass(fullWidth = false, lang?: string): string {
  if (fullWidth) return ARTICLE_WIDE_CONTENT_MAX_WIDTH_CLASS
  if (typeof lang === 'string' && lang.trim().toLowerCase().startsWith('en')) {
    return ARTICLE_EN_CONTENT_MAX_WIDTH_CLASS
  }
  return ARTICLE_CONTENT_MAX_WIDTH_CLASS
}

export function getArticleTocLeft(lang?: string): string {
  if (typeof lang === 'string' && lang.trim().toLowerCase().startsWith('en')) {
    return ARTICLE_EN_TOC_LEFT
  }
  return ARTICLE_TOC_LEFT
}
