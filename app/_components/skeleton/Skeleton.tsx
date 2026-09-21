type SkeletonProps = {
  className?: string
  count?: number
}

export const Skeleton = ({ className = "h-10", count = 1 }: SkeletonProps) => {
  if (count === 1) {
    return <div className={`animate-pulse rounded bg-black/5 dark:bg-white/10 ${className}`} />
  }

  return (
    <div className="flex flex-col gap-2">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className={`animate-pulse rounded bg-black/5 dark:bg-white/10 ${className}`}
        />
      ))}
    </div>
  )
}
