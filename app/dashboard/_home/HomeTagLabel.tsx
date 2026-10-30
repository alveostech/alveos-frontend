import { useTranslations } from "next-intl"
import { StatusTag, type StatusTagTone } from "@/app/_components/status-tag/StatusTag"
import type { HomeTag } from "./mockData"

const TAG_TONES: Record<HomeTag["kind"], StatusTagTone> = {
  review: "attention",
  send: "danger",
  breached: "danger",
  dueIn: "warning",
}

export const HomeTagLabel = ({ tag }: { tag: HomeTag }) => {
  const t = useTranslations("home.tags")

  return (
    <StatusTag tone={TAG_TONES[tag.kind]}>
      {tag.kind === "dueIn" ? t("dueIn", { minutes: tag.minutes }) : t(tag.kind)}
    </StatusTag>
  )
}
