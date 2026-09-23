import Link from "next/link"
import { ChevronRight } from "lucide-react"
import { useTranslations } from "next-intl"

export type BreadcrumbItem = {
  href: string
  label: string
}

type BreadcrumbProps = {
  items: BreadcrumbItem[]
}

export const Breadcrumb = ({ items }: BreadcrumbProps) => {
  const t = useTranslations("breadcrumb")

  return (
    <nav aria-label={t("label")}className="max-w-full truncate">
      <ol className="flex items-center gap-1 truncate text-xs text-zinc-500 dark:text-zinc-400">
        {items.map((item, index) => {
          const isLast = index === items.length - 1
          return (
            <li key={item.href} className="flex items-center gap-1 truncate">
              {isLast ? (
                <span
                  aria-current="page"
                  className="cursor-default truncate font-medium text-black dark:text-zinc-50"
                >
                  {item.label}
                </span>
              ) : (
                <>
                  <Link href={item.href} className="truncate hover:text-black dark:hover:text-zinc-50">
                    {item.label}
                  </Link>
                  <ChevronRight className="size-3 shrink-0 text-zinc-400 dark:text-zinc-600" />
                </>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
