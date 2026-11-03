import type { CSSProperties, ReactNode } from "react"
import { CircleAlert, Mail, Maximize2, Phone } from "lucide-react"
import { useTranslations } from "next-intl"
import { AskBar } from "@/app/_components/ask-bar/AskBar"
import { Button } from "@/app/_components/button/Button"
import { DashboardCard } from "@/app/_components/dashboard-card/DashboardCard"
import { LogoMark } from "@/app/_components/logo/Logo"
import { StatPill } from "@/app/_components/stat-pill/StatPill"
import { ASSISTANT, HOME_GREETING } from "./mockData"

// A tile of the pointy-top hex grid (radius 22): one full cell plus the sides of the offset row below it.
const HONEYCOMB_TILE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='38.1' height='66'%3E%3Cpath d='M19.05 0 38.1 11V33L19.05 44 0 33V11ZM19.05 44V66' fill='none' stroke='rgba(227,180,0,.17)'/%3E%3C/svg%3E"

// Strongest in the bottom-right corner and gone by the height of the pills, so the text above stays on a clean background.
const HONEYCOMB_MASK = "linear-gradient(335deg, #000 0%, #000 22%, transparent 52%)"

const HONEYCOMB_STYLE: CSSProperties = {
  backgroundImage: `url("${HONEYCOMB_TILE}")`,
  maskImage: HONEYCOMB_MASK,
  WebkitMaskImage: HONEYCOMB_MASK,
}

const FOCUS_RING_CLASSES = "outline-none focus-visible:ring-2 focus-visible:ring-[#E3B400]/60"

const SUGGESTION_CLASSES = `h-auto! border-white/8! bg-[#1f1f22]! px-4! py-[9px]! text-[13px]! text-[#f4f4f5]! hover:bg-white/10! ${FOCUS_RING_CLASSES}`

export const AssistantCard = ({ className }: { className?: string }) => {
  const t = useTranslations("home.assistant")
  const tCard = useTranslations("home.card")

  const hasNews = ASSISTANT.calls + ASSISTANT.emails + ASSISTANT.needsYou > 0

  return (
    <DashboardCard
      className={`relative isolate overflow-hidden border-white/12! bg-linear-to-b from-[#121212] to-[#161616] px-6! py-[22px]! ${className ?? ""}`}
      title={t("title")}
      icon={<LogoMark className="size-[30px]" />}
      action={
        <Button
          variant="outline"
          size="md"
          square
          pill
          icon={Maximize2}
          aria-label={tCard("expand")}
          className={`size-[42px]! border-white/14! hover:bg-white/10! ${FOCUS_RING_CLASSES}`}
        />
      }
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10" style={HONEYCOMB_STYLE} />

      <p className="mt-8 text-[15px] text-[#f4f4f5]">
        {t.rich("greeting", {
          name: HOME_GREETING.name,
          alvy: (chunks: ReactNode) => <strong className="font-bold text-[#E3B400]">{chunks}</strong>,
          muted: (chunks: ReactNode) => <span className="text-[#a1a1aa]">{chunks}</span>,
        })}
      </p>

      <p className="text-[36px] leading-[1.1] font-semibold tracking-[-0.02em] text-[#f4f4f5]">
        {t.rich("heading", { br: () => <br /> })}
      </p>

      {hasNews && (
        <>
          <p className="mt-1.5 text-[14.5px] leading-[1.55] text-[#a1a1aa]">
            {t.rich("context", {
              calls: ASSISTANT.calls,
              emails: ASSISTANT.emails,
              needs: ASSISTANT.needsYou,
              time: ASSISTANT.deadline,
              strong: (chunks: ReactNode) => <strong className="font-semibold text-[#f4f4f5]">{chunks}</strong>,
            })}
          </p>

          <div className="flex flex-wrap gap-1.5">
            <StatPill icon={Phone}>{t("stats.calls", { count: ASSISTANT.calls })}</StatPill>
            <StatPill icon={Mail}>{t("stats.emails", { count: ASSISTANT.emails })}</StatPill>
            <StatPill icon={CircleAlert}>{t("stats.needsYou", { count: ASSISTANT.needsYou })}</StatPill>
          </div>
        </>
      )}

      <div className="mt-auto flex flex-col gap-3 pt-3">
        <div className="flex flex-col items-start gap-2">
          <span className="text-[13px] text-[#a1a1aa]">{t("tryAsking")}</span>
          {ASSISTANT.needsYou > 0 && (
            <Button variant="surface" size="sm" pill className={SUGGESTION_CLASSES}>
              {t("suggestions.showThings", { count: ASSISTANT.needsYou })}
            </Button>
          )}
          <Button variant="surface" size="sm" pill className={SUGGESTION_CLASSES}>
            {t("suggestions.recurringProblems")}
          </Button>
          <Button variant="surface" size="sm" pill className={SUGGESTION_CLASSES}>
            {t("suggestions.weekSummary")}
          </Button>
        </div>

        <AskBar />
      </div>
    </DashboardCard>
  )
}
