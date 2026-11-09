"use client"

import { ImageUp } from "lucide-react"
import { useTranslations } from "next-intl"

type PublicPagePreviewProps = {
  organizationName: string
  departmentName: string
  /** Shown in the fake address bar. */
  address: string
  heading: string
  intro: string
  /** Off: the page shows a "not accepting tickets" message instead of the form. */
  accepting: boolean
  showPriority: boolean
  showAttachments: boolean
}

/**
 * A scaled-down picture of a department's public page, as a signed-in customer sees it.
 * Purely visual (nothing in it is interactive) — the settings next to it drive it.
 */
export const PublicPagePreview = ({
  organizationName,
  departmentName,
  address,
  heading,
  intro,
  accepting,
  showPriority,
  showAttachments,
}: PublicPagePreviewProps) => {
  const t = useTranslations("publicPagePreview")

  return (
    <div aria-hidden="true" className="overflow-hidden rounded-xl border border-black/8 bg-zinc-50 dark:border-white/[.145] dark:bg-white/[.03]">
      <div className="flex h-8 items-center gap-1.5 border-b border-black/8 bg-zinc-100 px-3 dark:border-white/[.145] dark:bg-white/[.05]">
        <span className="size-2 rounded-full bg-zinc-300 dark:bg-zinc-600" />
        <span className="size-2 rounded-full bg-zinc-300 dark:bg-zinc-600" />
        <span className="size-2 rounded-full bg-zinc-300 dark:bg-zinc-600" />
        <span className="ml-2 truncate font-mono text-[11px] text-zinc-500">{address}</span>
      </div>

      <div className="flex flex-col gap-4 p-6">
        <div className="flex items-center gap-2 text-xs font-semibold text-black dark:text-zinc-50">
          <span className="grid size-5 place-items-center rounded border border-dashed border-zinc-400 text-zinc-500 dark:text-zinc-400">
            <ImageUp className="size-3" />
          </span>
          {organizationName}
          <span className="font-normal text-zinc-500">· {departmentName}</span>
        </div>

        <div className="flex flex-col gap-1.5">
          <p className="text-xl font-semibold tracking-tight text-black dark:text-zinc-50">
            {heading || <span className="text-zinc-500 dark:text-zinc-400">{t("headingPlaceholder")}</span>}
          </p>
          {intro && <p className="text-xs leading-relaxed whitespace-pre-line text-zinc-600 dark:text-zinc-400">{intro}</p>}
        </div>

        {accepting ? (
          <div className="flex flex-col gap-2.5 rounded-lg border border-black/8 bg-white p-4 dark:border-white/[.145] dark:bg-black">
            <span className="text-[11px] font-medium text-black dark:text-zinc-50">{t("subject")}</span>
            <span className="h-7 rounded-md border border-black/12 dark:border-white/20" />
            <span className="text-[11px] font-medium text-black dark:text-zinc-50">{t("description")}</span>
            <span className="h-16 rounded-md border border-black/12 dark:border-white/20" />
            {showPriority && (
              <>
                <span className="text-[11px] font-medium text-black dark:text-zinc-50">{t("priority")}</span>
                <span className="h-7 w-1/2 rounded-md border border-black/12 dark:border-white/20" />
              </>
            )}
            {showAttachments && (
              <span className="grid h-10 place-items-center rounded-md border border-dashed border-black/20 text-[11px] text-zinc-500 dark:border-white/25">
                {t("dropFiles")}
              </span>
            )}
            <span className="self-end rounded-md bg-black px-3 py-1.5 text-[11px] font-medium text-white dark:bg-zinc-50 dark:text-black">
              {t("submit")}
            </span>
          </div>
        ) : (
          <p className="rounded-lg border border-black/8 bg-white p-4 text-xs text-zinc-600 dark:border-white/[.145] dark:bg-black dark:text-zinc-400">
            {t("closed")}
          </p>
        )}
      </div>
    </div>
  )
}
