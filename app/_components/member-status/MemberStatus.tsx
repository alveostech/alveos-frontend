import { useTranslations } from "next-intl"

type MemberStatusProps = {
  /** Blocked in this organization. */
  blocked: boolean
  /** False while they haven't finished their account from the invite link. */
  accountCompleted: boolean
}

/** A member's status in a members table: blocked, invited (pending), or active. */
export const MemberStatus = ({ blocked, accountCompleted }: MemberStatusProps) => {
  const t = useTranslations("members.status")

  if (blocked) {
    return <span className="text-red-600 dark:text-red-400">{t("blocked")}</span>
  }
  if (!accountCompleted) {
    return <span className="text-amber-700 dark:text-amber-400">{t("invited")}</span>
  }
  return <span className="text-zinc-600 dark:text-zinc-400">{t("active")}</span>
}
