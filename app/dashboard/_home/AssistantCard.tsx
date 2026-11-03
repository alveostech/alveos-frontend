import { Maximize2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { AskBar } from "@/app/_components/ask-bar/AskBar"
import { AssistantHero } from "@/app/_components/assistant-hero/AssistantHero"
import { Button } from "@/app/_components/button/Button"
import { DashboardCard } from "@/app/_components/dashboard-card/DashboardCard"
import { LogoMark } from "@/app/_components/logo/Logo"

const SUGGESTION_KEYS = ["weekSummary", "sameCause", "topQuestions"] as const

export const AssistantCard = ({ className }: { className?: string }) => {
  const t = useTranslations("home.assistant")
  const tCard = useTranslations("home.card")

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
      <AssistantHero />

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

      <AskBar />
    </DashboardCard>
  )
}
