"use client"

import type { ReactNode } from "react"
import { AlignLeft, History, Mic, Repeat, RotateCcw, Zap, type LucideIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { AlvyComposer } from "@/app/_components/alvy-composer/AlvyComposer"
import { useAlvyFiles } from "@/app/_components/alvy-composer/use-alvy-files"
import { AlvyOrb } from "@/app/_components/alvy-orb/AlvyOrb"
import { AssistantConversation } from "@/app/_components/assistant-chat/AssistantConversation"
import { Button } from "@/app/_components/button/Button"
import { FileDropOverlay } from "@/app/_components/file-drop-overlay/FileDropOverlay"
import { HoneycombTexture } from "@/app/_components/honeycomb-texture/HoneycombTexture"
import { useAssistantConversation } from "@/app/_providers/assistant-provider"
import { useSession } from "@/app/_providers/session-provider"
import { ASSISTANT } from "../_home/mockData"
import { ALVY_CITATIONS, ALVY_DEPARTMENTS } from "./mockData"

// Full on the right at mid height, fading to the left and to the top.
const HONEYCOMB_MASK = "radial-gradient(ellipse 70% 80% at 85% 55%, #000 0%, transparent 70%)"

const SUGGESTIONS: { key: "callToTicket" | "attention" | "recurring" | "weekSummary", icon: LucideIcon }[] = [
  { key: "callToTicket", icon: Mic },
  { key: "attention", icon: Zap },
  { key: "recurring", icon: Repeat },
  { key: "weekSummary", icon: AlignLeft },
]

const strong = (chunks: ReactNode) => <strong className="font-semibold text-[#f4f4f5]">{chunks}</strong>

/** The Alvy page: a welcome with the sphere until the first question, then the conversation. */
export const AlvyScreen = () => {
  const t = useTranslations("alvyPage")
  const tHome = useTranslations("home.assistant")
  const tCard = useTranslations("home.card")
  const tChat = useTranslations("assistantChat")
  const { user } = useSession()
  const { exchanges, ask, reset } = useAssistantConversation()
  const { files, rejected, add, remove, clear } = useAlvyFiles()
  const started = exchanges.length > 0
  const hasNews = ASSISTANT.calls + ASSISTANT.emails + ASSISTANT.needsYou > 0

  const handleAsk = (question: string) => {
    clear()
    void ask(question)
  }

  const composer = (autoFocus: boolean) => (
    <AlvyComposer
      onSend={handleAsk}
      files={files}
      rejected={rejected}
      onAddFiles={add}
      onRemoveFile={remove}
      departments={ALVY_DEPARTMENTS}
      citations={ALVY_CITATIONS}
      autoFocus={autoFocus}
    />
  )

  return (
    <>
      <main className="relative isolate flex h-screen min-w-0 flex-1 flex-col overflow-hidden bg-black text-[#f4f4f5]">
        <HoneycombTexture stroke="rgba(245,211,59,.09)" mask={HONEYCOMB_MASK} />

        <header className="flex h-14 shrink-0 items-center justify-end gap-3 px-4">
          {/* No visible title: the sidebar's logo is right beside it. Screen readers still get the page's name. */}
          <h1 className="sr-only">{tHome("title")}</h1>
          <div className="flex shrink-0 items-center gap-2">
            {started && (
              <Button variant="ghost" size="sm" icon={RotateCcw} onClick={reset}>
                {tChat("newChat")}
              </Button>
            )}
            {/* Off until there's the conversation history. */}
            <button
              type="button"
              disabled
              aria-label={tCard("history")}
              className="flex size-8 cursor-not-allowed items-center justify-center rounded-lg text-[#a1a1aa]"
            >
              <History aria-hidden size={18} />
            </button>
          </div>
        </header>

        <div className="relative min-h-0 flex-1">
          {/* Stays through its fade, under the conversation that replaces it. */}
          <div
            inert={started}
            className={`absolute inset-0 overflow-y-auto transition-[opacity,display] transition-discrete duration-200 motion-reduce:transition-none ${
              started ? "hidden opacity-0" : "block opacity-100 starting:opacity-0"
            }`}
          >
            <div className="flex min-h-full -translate-y-[34px] flex-col items-center justify-center px-6 pt-[34px] pb-6">
              <div className="-mt-[30px] -mb-[36px]">
                <AlvyOrb size={240} />
              </div>

              <p className="h-6 text-center text-[16px] text-[#d4d4d8]">
                {user && t.rich("greeting", {
                  name: user.name.split(" ")[0],
                  alvy: (chunks: ReactNode) => <strong className="font-semibold text-[#f5d33b]">{chunks}</strong>,
                })}
              </p>
              <h2 className="mt-2 text-center text-[40px] leading-tight font-bold tracking-[-0.03em] text-[#f4f4f5]">{t("heading")}</h2>
              {hasNews && (
                <p className="mt-2.5 text-center text-[15px] text-[#a1a1aa]">
                  {t.rich("status", {
                    calls: ASSISTANT.calls,
                    emails: ASSISTANT.emails,
                    needs: ASSISTANT.needsYou,
                    time: ASSISTANT.deadline,
                    strong,
                  })}
                </p>
              )}

              <div className="mt-[26px] w-full max-w-[740px]">{composer(false)}</div>

              <p className="mt-5 text-[12.5px] text-[#71717a]">{tHome("tryAsking")}</p>
              <div className="mt-2.5 flex max-w-[780px] flex-wrap justify-center gap-2.5">
                {SUGGESTIONS.map(({ key, icon: Icon }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleAsk(t(`suggestions.${key}`))}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#26262a] bg-[#161618] px-[15px] py-[9px] text-[13.5px] font-medium text-[#f4f4f5] transition-colors duration-150 outline-none hover:bg-[#222226] focus-visible:ring-2 focus-visible:ring-[#f5d33b]/60"
                  >
                    <Icon aria-hidden size={15} className="shrink-0 text-[#f5d33b]" />
                    {t(`suggestions.${key}`)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {started && (
            <div className="absolute inset-0 flex flex-col">
              <div className="min-h-0 flex-1 overflow-y-auto px-6 pt-2 pb-6">
                <AssistantConversation exchanges={exchanges} active />
              </div>
              <div className="mx-auto w-full max-w-[788px] shrink-0 px-6 pb-4">{composer(true)}</div>
            </div>
          )}
        </div>
      </main>

      {/* Outside `main`, whose isolation would keep it under the sidebar. */}
      <FileDropOverlay label={t("dropFiles")} onDrop={add} />
    </>
  )
}
