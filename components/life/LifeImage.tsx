import type { PublicPhoto } from '@/lib/life/types'

interface LifeImageProps {
  photo: Pick<PublicPhoto, 'thumbUrl' | 'displayUrl' | 'width' | 'height' | 'alt' | 'caption'>
  variant?: 'thumb' | 'display'
  priority?: boolean
  className?: string
  showCaption?: boolean
}

/**
 * Renders controlled Life media using a plain `<img>` element (bypassing Next.js
 * image optimization cache) so withdrawn revisions immediately return 404.
 * Reserves exact aspect ratio to prevent layout shifts.
 */
export default function LifeImage({
  photo,
  variant = 'display',
  priority = false,
  className = '',
  showCaption = false
}: LifeImageProps) {
  const src = variant === 'thumb' ? photo.thumbUrl : photo.displayUrl
  const width = Math.max(1, photo.width || 1600)
  const height = Math.max(1, photo.height || 1200)

  return (
    <figure className="m-0 overflow-hidden rounded border border-stone-200 bg-stone-100 dark:border-stone-800 dark:bg-stone-900">
      <div style={{ aspectRatio: `${width} / ${height}` }} className="relative w-full overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={photo.alt || photo.caption || '生活照片'}
          width={width}
          height={height}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          className={`h-full w-full object-cover ${className}`}
        />
      </div>
      {showCaption && photo.caption && (
        <figcaption className="px-3 py-1.5 text-xs text-stone-500 dark:text-stone-400">
          {photo.caption}
        </figcaption>
      )}
    </figure>
  )
}
