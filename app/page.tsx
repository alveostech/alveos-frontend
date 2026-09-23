import Link from "next/link"
import { useTranslations } from "next-intl"

export default function Home() {
  const t = useTranslations("login")

  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <Link
        href="/login"
        className="rounded bg-black px-4 py-2 text-sm font-medium text-white dark:bg-white dark:text-black"
      >
        {t("submit")}
      </Link>
    </div>
  )
}
