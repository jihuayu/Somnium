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

// All columns share a marker so a route change can animate them together.
export const ARTICLE_CONTENT_MAX_WIDTH_CLASS = 'reading-column max-w-[48rem]'
export const ARTICLE_EN_CONTENT_MAX_WIDTH_CLASS = 'reading-column max-w-[44rem]'
export const ARTICLE_WIDE_CONTENT_MAX_WIDTH_CLASS = 'reading-column max-w-[60rem]'
export const ARTICLE_TOC_WIDTH_PX = 260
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
