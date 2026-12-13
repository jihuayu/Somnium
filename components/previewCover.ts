// Share the background budget across rows. Direct interactions bypass the queue.
const pending = new Set<() => Promise<void>>()
let active = 0

function drain() {
  while (active < 3 && pending.size) {
    const next = pending.values().next().value!
    pending.delete(next)
    active++
    void next().finally(() => {
      active--
      drain()
    })
  }
}

export function observeCover(row: HTMLElement, pageId: string, ready: (url: string) => void) {
  const src = '/api/og/notion?pageId=' + encodeURIComponent(pageId) + '&variant=preview'
  let observer: IntersectionObserver | undefined
  let started = false
  let disposed = false

  async function load(priority: 'low' | 'high') {
    if (started || disposed) return
    started = true
    observer?.disconnect()
    const image = new Image()
    image.fetchPriority = priority
    image.src = src
    try {
      await image.decode()
      if (!disposed) ready(src)
    } catch {
      // No cover (204) or unavailable image: keep the text-only card.
    }
  }

  const background = () => load('low')
  const prioritize = () => {
    pending.delete(background)
    void load('high')
  }
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  if (!connection?.saveData && typeof IntersectionObserver !== 'undefined') {
    observer = new IntersectionObserver(([entry]) => {
      if (disposed || started) return
      if (entry.isIntersecting) {
        pending.add(background)
        drain()
      } else {
        pending.delete(background)
      }
    }, { rootMargin: '160px 0px' })
    observer.observe(row)
  }
  row.addEventListener('pointerenter', prioritize)
  row.addEventListener('focusin', prioritize)
  row.addEventListener('pointerdown', prioritize)
  return () => {
    disposed = true
    pending.delete(background)
    observer?.disconnect()
    row.removeEventListener('pointerenter', prioritize)
    row.removeEventListener('focusin', prioritize)
    row.removeEventListener('pointerdown', prioritize)
  }
}
