import { BookOpen, Mail, Maximize2, Phone, SquareCheckBig, TriangleAlert, Upload } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { ActionRow } from "@/app/_components/action-row/ActionRow"
import { AskBar } from "@/app/_components/ask-bar/AskBar"
import { AssistantHero, type AssistantHeroChip } from "@/app/_components/assistant-hero/AssistantHero"
import { Button } from "@/app/_components/button/Button"
import { DashboardCard } from "@/app/_components/dashboard-card/DashboardCard"
import { LogoMark } from "@/app/_components/logo/Logo"
import { HomeTagLabel } from "./HomeTagLabel"
import { ASSISTANT, type HomeActionIcon } from "./mockData"

const ACTION_ICONS: Record<HomeActionIcon, LucideIcon> = {
  changes: SquareCheckBig,
  draft: Mail,
  overdue: TriangleAlert,
}

const SUGGESTION_KEYS = ["slaBreach", "errorTrend", "articleFromIssues"] as const

export const AssistantCard = ({ className }: { className?: string }) => {
  const t = useTranslations("home.assistant")
  const tCard = useTranslations("home.card")

  const chips: AssistantHeroChip[] = [
    {
      key: "calls",
      icon: <Phone size={14} strokeWidth={1.8} />,
      label: t("chips.calls", { count: ASSISTANT.calls }),
      positionClass: "top-[18px] left-3.5",
    },
    {
      key: "emails",
      icon: <Mail size={14} strokeWidth={1.8} />,
      label: t("chips.emails", { count: ASSISTANT.emails }),
      positionClass: "top-14 right-3.5",
    },
    {
      key: "articles",
      icon: <BookOpen size={14} strokeWidth={1.8} />,
      label: t("chips.articles", { count: ASSISTANT.articles }),
      positionClass: "bottom-[18px] left-7",
    },
    {
      key: "tools",
      icon: <span className="size-2 rounded-full bg-[#22c55e]" />,
      label: t("chips.tools", { count: ASSISTANT.tools }),
      positionClass: "right-5 bottom-6",
    },
  ]

  return (
    <DashboardCard
      className={className}
      title={t("title")}
      icon={
        <span className="flex size-[34px] items-center justify-center rounded-[10px] border border-[#333333] bg-[#232327]">
          <LogoMark className="size-[22px]" />
        </span>
      }
      action={<Button variant="outline" size="md" square pill icon={Maximize2} aria-label={tCard("expand")} />}
    >
      <AssistantHero chips={chips} />

      <p className="text-[14.5px] leading-[1.55] text-[#ececec]">
        {t.rich("summary", {
          calls: ASSISTANT.calls,
          emails: ASSISTANT.emails,
          needs: ASSISTANT.needsYou,
          time: ASSISTANT.deadline,
          strong: (chunks) => <strong className="font-semibold">{chunks}</strong>,
        })}
      </p>

      <div className="flex flex-col gap-2">
        {ASSISTANT.actions.map((action) => {
          const Icon = ACTION_ICONS[action.icon]
          return (
            <ActionRow
              key={action.id}
              leading={<Icon size={17} strokeWidth={1.8} />}
              trailing={<HomeTagLabel tag={action.tag} />}
            >
              {action.label}
            </ActionRow>
          )
        })}
      </div>

      <AskBar />

      <div className="flex flex-col gap-2">
        <span className="text-xs text-[#a1a1aa]">{t("tryAsking")}</span>
        <div className="flex flex-wrap gap-1.5">
          {SUGGESTION_KEYS.map((key) => (
            <Button key={key} variant="surface" size="sm" pill>
              {t(`suggestions.${key}`)}
            </Button>
          ))}
        </div>
      </div>

      <div className="flex-1" />

      <div className="flex gap-2.5">
        <Button variant="accent" size="lg" pill className="flex-1">
          {t("reviewAll")}
        </Button>
        <Button variant="surface" size="lg" square pill icon={Upload} aria-label={t("upload")} />
      </div>
    </DashboardCard>
  )
}
