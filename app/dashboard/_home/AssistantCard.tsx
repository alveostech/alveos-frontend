"use client"

import type { ReactNode } from "react"
import { useRouter } from "next/navigation"
import { Maximize2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { DashboardCard } from "@/app/_components/dashboard-card/DashboardCard"
import { HoneycombTexture } from "@/app/_components/honeycomb-texture/HoneycombTexture"
import { LogoMark } from "@/app/_components/logo/Logo"
import { AutoDraftToggle } from "./AutoDraftToggle"
import { HomeAssistantPrompt } from "./HomeAssistantPrompt"
import { ASSISTANT, HOME_GREETING } from "./mockData"

// Strongest in the bottom-right corner and gone by the height of the pills, so the text above stays on a clean background.
const HONEYCOMB_MASK = "linear-gradient(335deg, #000 0%, #000 22%, transparent 52%)"

const FOCUS_RING_CLASSES = "outline-none focus-visible:ring-2 focus-visible:ring-[#E3B400]/60"

export const AssistantCard = ({ className }: { className?: string }) => {
  const t = useTranslations("home.assistant")
  const tCard = useTranslations("home.card")
  const router = useRouter()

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
          onClick={() => router.push("/dashboard/alvy")}
          className={`size-[42px]! border-white/14! hover:bg-white/10! ${FOCUS_RING_CLASSES}`}
        />
      }
    >
      <HoneycombTexture stroke="rgba(227,180,0,.17)" mask={HONEYCOMB_MASK} />

      <p className="mt-3 text-[14px] text-[#f4f4f5]">
        {t.rich("greeting", {
          name: HOME_GREETING.name,
          alvy: (chunks: ReactNode) => <strong className="font-bold text-[#E3B400]">{chunks}</strong>,
          muted: (chunks: ReactNode) => <span className="text-[#a1a1aa]">{chunks}</span>,
        })}
      </p>

      <p className="text-[28px] leading-[1.1] font-semibold tracking-[-0.02em] text-[#f4f4f5]">
        {t.rich("heading", { br: () => <br /> })}
      </p>

      {hasNews && (
        <p className="mt-1.5 text-[14.5px] leading-[1.55] text-[#a1a1aa]">
          {t.rich("context", {
            calls: ASSISTANT.calls,
            emails: ASSISTANT.emails,
            needs: ASSISTANT.needsYou,
            time: ASSISTANT.deadline,
            strong: (chunks: ReactNode) => <strong className="font-semibold text-[#f4f4f5]">{chunks}</strong>,
          })}
        </p>
      )}

      <AutoDraftToggle initialChecked={ASSISTANT.autoDraft} />

      <HomeAssistantPrompt />
    </DashboardCard>
  )
}
