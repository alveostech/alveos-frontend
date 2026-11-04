import { useTranslations } from "next-intl"

/** A small yellow tag saying an entry is powered by AI. For dark surfaces. */
export const AiTag = () => {
  const t = useTranslations("aiTag")

  return (
    <span className="inline-flex h-[18px] shrink-0 items-center rounded-md bg-sidebar-accent px-1.5 text-[10px] font-bold text-black">
      {t("label")}
    </span>
  )
}
