export type SiteLang = 'zh' | 'en'

export interface SiteDictionary {
  lang: SiteLang
  htmlLang: 'zh-CN' | 'en'
  localeCode: 'zh-CN' | 'en-US'
  ogLocale: 'zh-CN' | 'en-US'
  basePath: '' | '/en'
  feedPath: '/feed' | '/en/feed'
  site: {
    title: string
    description: string
    author: string
  }
  dateMention: {
    absoluteDateFormat: string
    absoluteDateTimeFormat: string
  }
  nav: {
    INDEX: string
    TOPICS: string
    LIFE: string
    ABOUT: string
    RSS: string
    SEARCH: string
    SWITCH_LANG: string
    SWITCH_LANG_LABEL: string
    UNTRANSLATED_NOTICE: string
    UNTRANSLATED_HOME_CTA: string
  }
  pagination: {
    PREV: string
    NEXT: string
  }
  post: {
    BACK: string
    TOP: string
    UNTRANSLATED_FALLBACK_BANNER: string
    UNTRANSLATED_ORIGINAL_LINK: string
    UNTRANSLATED_HOME_LINK: string
  }
  search: {
    PLACEHOLDER: string
    PLACEHOLDER_IN_TAG: (tag: string) => string
    LABEL: string
    LABEL_IN_TAG: (tag: string) => string
    HINT_DEFAULT: string
    HINT_MIN_LENGTH: (min: number) => string
    SEARCHING: string
    SEARCHING_STATUS: string
    SEARCH_FAILED_PREFIX: string
    EMPTY: string
  }
  page: {
    ERROR_404: {
      MESSAGE: string
    }
  }
  tagMap: Record<string, string>
}

export const zhDictionary: SiteDictionary = {
  lang: 'zh',
  htmlLang: 'zh-CN',
  localeCode: 'zh-CN',
  ogLocale: 'zh-CN',
  basePath: '',
  feedPath: '/feed',
  site: {
    title: '浮生纪梦',
    description: '大梦一场，浮生今歇',
    author: '纪华裕'
  },
  dateMention: {
    absoluteDateFormat: 'YYYY年M月D日',
    absoluteDateTimeFormat: 'YYYY年M月D日 HH:mm:ss'
  },
  nav: {
    INDEX: '文章',
    TOPICS: '专题',
    LIFE: '生活',
    ABOUT: '关于',
    RSS: '订阅',
    SEARCH: '搜索',
    SWITCH_LANG: 'EN',
    SWITCH_LANG_LABEL: 'Switch to English',
    UNTRANSLATED_NOTICE: 'This post is not yet available in English.',
    UNTRANSLATED_HOME_CTA: 'Go to English Home →'
  },
  pagination: {
    PREV: '上一页',
    NEXT: '下一页'
  },
  post: {
    BACK: '返回',
    TOP: '回到顶部',
    UNTRANSLATED_FALLBACK_BANNER: '该文章暂无中文版本，当前展示英文原文。',
    UNTRANSLATED_ORIGINAL_LINK: '查看原文',
    UNTRANSLATED_HOME_LINK: '返回中文首页 →'
  },
  search: {
    PLACEHOLDER: '搜索文章',
    PLACEHOLDER_IN_TAG: (tag: string) => `在 #${tag} 中搜索`,
    LABEL: '搜索文章',
    LABEL_IN_TAG: (tag: string) => `在 ${tag} 中搜索文章`,
    HINT_DEFAULT: '输入关键词搜索文章。',
    HINT_MIN_LENGTH: (min: number) => `请至少输入 ${min} 个字符以搜索文章。`,
    SEARCHING: '搜索中...',
    SEARCHING_STATUS: '正在搜索文章。',
    SEARCH_FAILED_PREFIX: '搜索失败：',
    EMPTY: '未找到相关文章。'
  },
  page: {
    ERROR_404: {
      MESSAGE: '什么也没有'
    }
  },
  tagMap: {}
}

export default zhDictionary
