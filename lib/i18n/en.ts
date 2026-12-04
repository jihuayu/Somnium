import type { SiteDictionary } from './zh'

export const enDictionary: SiteDictionary = {
  lang: 'en',
  htmlLang: 'en',
  localeCode: 'en-US',
  ogLocale: 'en-US',
  basePath: '/en',
  feedPath: '/en/feed',
  site: {
    title: 'Somnium',
    description: 'A fleeting dream, where floating life rests',
    author: 'Huayu Ji'
  },
  dateMention: {
    absoluteDateFormat: 'MMM D, YYYY',
    absoluteDateTimeFormat: 'MMM D, YYYY HH:mm:ss'
  },
  nav: {
    INDEX: 'Blog',
    ABOUT: 'About',
    RSS: 'RSS',
    SEARCH: 'Search',
    SWITCH_LANG: '中文',
    SWITCH_LANG_LABEL: '切换到中文',
    UNTRANSLATED_NOTICE: 'This post is not yet available in Chinese',
    UNTRANSLATED_HOME_CTA: 'Go to Chinese Home →'
  },
  pagination: {
    PREV: 'Prev',
    NEXT: 'Next'
  },
  post: {
    BACK: 'Back',
    TOP: 'Top',
    UNTRANSLATED_FALLBACK_BANNER: 'This post is not yet available in English. Showing the original Chinese article.',
    UNTRANSLATED_ORIGINAL_LINK: 'Canonical link',
    UNTRANSLATED_HOME_LINK: 'Browse English posts →'
  },
  search: {
    PLACEHOLDER: 'Search Articles',
    PLACEHOLDER_IN_TAG: (tag: string) => `Search in #${tag}`,
    LABEL: 'Search articles',
    LABEL_IN_TAG: (tag: string) => `Search posts in ${tag}`,
    HINT_DEFAULT: 'Type keywords to search posts in Notion.',
    HINT_MIN_LENGTH: (min: number) => `Type at least ${min} characters to search posts in Notion.`,
    SEARCHING: 'Searching...',
    SEARCHING_STATUS: 'Searching posts.',
    SEARCH_FAILED_PREFIX: 'Search failed: ',
    EMPTY: 'No posts found.'
  },
  page: {
    ERROR_404: {
      MESSAGE: 'Nothing here'
    }
  },
  tagMap: {
    随笔: 'Essays',
    技术: 'Tech',
    影评: 'Films',
    书评: 'Books'
  }
}

export default enDictionary
