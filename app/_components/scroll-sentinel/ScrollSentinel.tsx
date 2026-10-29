"use client"

import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { useLoadMore } from "@/app/_hooks/use-load-more"

type ScrollSentinelProps = {
  /** Loads the next page. */
  onLoadMore: () => void
  /** There are more pages to load. */
  hasMore: boolean
  /** A page is loading: a placeholder shows, and no other load starts. */
  loading: boolean
  /** Sizes the placeholder, e.g. "h-16" for a card. */
  className?: string
}

/**
 * The end of a scroll-to-load list: placed after its last item, it loads the next page when it
 * scrolls into view, and shows a placeholder while that page loads. Renders nothing once
 * everything is loaded.
 */
export const ScrollSentinel = ({ onLoadMore, hasMore, loading, className = "h-10" }: ScrollSentinelProps) => {
  const ref = useLoadMore(onLoadMore, hasMore && !loading)

  if (loading) {
    return <Skeleton className={className} />
  }
  return hasMore ? <div ref={ref} className="h-px" /> : null
}
