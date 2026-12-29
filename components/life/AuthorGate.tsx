'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { createLifeAdminClient, getAtriumLifeAdminOrigin, LifeAdminApiError } from '@/lib/life/adminClient'

const preview = /^https:\/\/[a-z0-9][a-z0-9-]*-wwwao102oiws\.vercel\.app$/
type Access = 'loading' | 'ready' | 'login' | 'denied' | 'offline' | 'unsupported' | 'blocked'

async function checkAuthor(): Promise<Access> {
  const api = getAtriumLifeAdminOrigin()
  const isPreview = preview.test(location.origin)
  if (!api || (new URL(api).origin === 'https://atrium.jihuayu.com' &&
    location.origin !== 'https://blog.jihuayu.com' && !isPreview)) return 'unsupported'
  const code = isPreview && new URLSearchParams(location.hash.slice(1)).get('life-preview')
  if (code) {
    history.replaceState(history.state, '', location.pathname + location.search)
    const response = await fetch(new URL('/api/v1/life/admin/preview/exchange', api), {
      method: 'POST', credentials: 'include', cache: 'no-store', redirect: 'error',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code })
    })
    if (!response.ok) return 'login'
  }
  try {
    await createLifeAdminClient().listMoments()
    return 'ready'
  } catch (error) {
    const status = error instanceof LifeAdminApiError ? error.status : 0
    if (status === 401) return code ? 'blocked' : 'login'
    return status === 403 ? 'denied' : 'offline'
  }
}

export default function AuthorGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Access>('loading')
  useEffect(() => {
    let active = true
    // 延迟到挂载完成后再消费一次性授权码，避免开发模式重复挂载。
    const timer = window.setTimeout(() => {
      void checkAuthor().then(result => { if (active) setState(result) })
        .catch(() => { if (active) setState('offline') })
    }, 0)
    return () => { active = false; window.clearTimeout(timer) }
  }, [])

  if (state === 'ready') return children
  if (state === 'loading') return <p role="status">正在确认作者身份…</p>
  const isPreview = preview.test(location.origin)
  const messages = {
    login: isPreview ? '请登录 Account 并确认当前预览地址。授权仅在此预览站生效，有效期 15 分钟。' : '请先登录作者账号，再继续管理生活记录。',
    denied: '当前账号没有作者权限，请切换到已授权的账号。',
    offline: '无法连接作者服务，请稍后重试。',
    unsupported: '当前站点不支持作者登录，请从正式博客进入。',
    blocked: '浏览器未保存预览授权。请使用支持分区 Cookie 的浏览器，或前往正式博客。'
  }
  const useBlog = state === 'unsupported' || state === 'blocked'
  const loginPath = isPreview
    ? '/api/v1/life/preview/authorize?site=' + encodeURIComponent(location.origin)
    : '/api/v1/auth/account/authorize?redirect_uri=' + encodeURIComponent(location.origin + location.pathname)
  const href = useBlog ? 'https://blog.jihuayu.com' + location.pathname
    : state === 'login' ? new URL(loginPath, getAtriumLifeAdminOrigin()).href : location.pathname
  return (
    <section className="space-y-4 rounded-xl border border-stone-300 p-6 text-sm dark:border-stone-700">
      <p role="status">{messages[state]}</p>
      <a className="inline-block rounded-lg bg-stone-900 px-4 py-2 text-white dark:bg-stone-100 dark:text-stone-900" href={href}>
        {useBlog ? '前往正式博客' : state === 'login' ? '使用 Account 登录' : '重新检查'}
      </a>
    </section>
  )
}
