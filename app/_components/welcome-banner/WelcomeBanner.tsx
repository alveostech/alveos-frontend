"use client"

import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"

type WelcomeBannerProps = {
  userName?: string | null
  organizationName?: string | null
  loading?: boolean
  className?: string
}

export const WelcomeBanner = ({
  userName,
  organizationName,
  loading = false,
  className,
}: WelcomeBannerProps) => {
  // Same 1s grace period the sidebar uses: a fast session fetch shouldn't flash
  // a skeleton, but a slow one shouldn't leave the banner blank either.
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)

  if (loading) {
    return (
      <div className={`flex flex-col gap-2 ${className ?? ""}`}>
        {showLoadingSkeleton && (
          <>
            <Skeleton className="h-7 w-64" />
            <Skeleton className="h-5 w-80" />
          </>
        )}
      </div>
    )
  }

  return (
    <div className={`flex flex-col gap-1 ${className ?? ""}`}>
      <h2 className="text-xl font-semibold tracking-tight text-black dark:text-zinc-50">
        {userName ? `Welcome back, ${userName}` : "Welcome back"}
      </h2>
      <p className="text-sm text-zinc-500 dark:text-zinc-400">
        {organizationName
          ? `Here's what's happening at ${organizationName} today.`
          : "Here's what's happening today."}
      </p>
    </div>
  )
}
