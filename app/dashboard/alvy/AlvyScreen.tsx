"use client"

import { useEffect, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { AlignLeft, Repeat, Zap, type LucideIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { AlvyComposer } from "@/app/_components/alvy-composer/AlvyComposer"
import { useAlvyDepartment } from "@/app/_components/alvy-composer/use-alvy-department"
import { useAlvyFiles } from "@/app/_components/alvy-composer/use-alvy-files"
import { AlvyActivityHeader } from "@/app/_components/alvy-activity-panel/AlvyActivityHeader"
import { AlvyActivityPanel } from "@/app/_components/alvy-activity-panel/AlvyActivityPanel"
import { AlvyHistoryPanel } from "@/app/_components/alvy-history/AlvyHistoryPanel"
import { useAlvyPanel } from "@/app/_components/alvy-history/use-alvy-panel"
import { AlvyOrb } from "@/app/_components/alvy-orb/AlvyOrb"
import { AlvyTranscribedNotice } from "@/app/_components/alvy-transcribed-notice/AlvyTranscribedNotice"
import { AssistantConversation } from "@/app/_components/assistant-chat/AssistantConversation"
import { FileDropOverlay } from "@/app/_components/file-drop-overlay/FileDropOverlay"
import { UrlIssueDrawer } from "@/app/_components/issue-detail/UrlIssueDrawer"
import { useIssueDrawerQueryState } from "@/app/_hooks/use-issue-drawer-query-state"
import { HoneycombTexture } from "@/app/_components/honeycomb-texture/HoneycombTexture"
import { useAssistantConversation } from "@/app/_providers/assistant-provider"
import { useSession } from "@/app/_providers/session-provider"
import { useTheme } from "@/app/_providers/theme-provider"
import { useConversationQueryState } from "./use-conversation-query-state"

// Full on the right at mid height, fading to the left and to the top.
const HONEYCOMB_MASK = "radial-gradient(ellipse 70% 80% at 85% 55%, #000 0%, transparent 70%)"
// Yellow at 9% is just visible on black; on the light page the same lines need a deeper yellow, stronger.
const HONEYCOMB_STROKE = { dark: "rgba(245,211,59,.09)", light: "rgba(217,185,42,.3)" } as const

const SUGGESTIONS: { key: "attention" | "recurring" | "weekSummary", icon: LucideIcon }[] = [
  { key: "attention", icon: Zap },
  { key: "recurring", icon: Repeat },
  { key: "weekSummary", icon: AlignLeft },
]

/** The Alvy page: its history on the left; a welcome with the sphere until the first question, then the conversation. */
export const AlvyScreen = () => {
  const t = useTranslations("alvyPage")
  const { user, loading, activeOrganizationId } = useSession()
  const { theme } = useTheme()
  const router = useRouter()
  // Alvy works inside an organization: staff in none land on their own dashboard instead
  const staffHome = !loading && user?.role === "STAFF" && activeOrganizationId === null
  useEffect(() => {
    if (staffHome) {
      router.replace("/dashboard/staff")
    }
  }, [staffHome, router])
  const {
    activities, activeId, active, exchanges, ask, open, reset, rename, remove: removeActivity, confirm, dismiss,
    transcribed, dismissTranscribed, nameSpeakers, stoppable, stop,
  } = useAssistantConversation()
  const { files, ready, rejected, add, remove, clear } = useAlvyFiles()
  const { departments, department, select: selectDepartment } = useAlvyDepartment()
  const conversationUrl = useConversationQueryState({ ready: activities !== null, activeId, open })
  const { openIssue } = useIssueDrawerQueryState()
  // `lg` and `xl`: the `max-*` classes of the panels.
  const historyPanel = useAlvyPanel({ storageName: "alvyHistoryOpen", narrowQuery: "(width < 64rem)" })
  const activityPanel = useAlvyPanel({ storageName: "alvyActivityPanelOpen", narrowQuery: "(width < 80rem)" })
  // the URL names a conversation not on screen yet (e.g. right after a reload): its layout shows, not the welcome
  const opening = conversationUrl.conversationId !== null && active?.id !== conversationUrl.conversationId
  const started = exchanges.length > 0 || opening
  // the panel beside the conversation shows its files and the tickets Alvy proposed
  const hasDetails = exchanges.some((exchange) => exchange.files.length > 0) || (active?.tickets.length ?? 0) > 0
  const savedId = active?.id ?? null

  // the composer only sends once every file is uploaded (recordings are transcribed after); failed ones stay behind
  const handleAsk = (question: string) => {
    clear()
    void ask(question, ready, department?.id)
  }

  // the recording is already in the conversation: the question only asks Alvy to read it, leaving the composer as it is
  const handleAnalyze = (recording: { fileId: number, fileName: string }) => {
    dismissTranscribed(recording.fileId)
    void ask(t("analyzeRecording", { name: recording.fileName }), [], department?.id)
  }

  const handleNew = () => {
    clear()
    reset()
    conversationUrl.clear()
    historyPanel.dismiss()
    activityPanel.dismiss()
  }

  const handleSelect = (id: number) => {
    conversationUrl.select(id)
    historyPanel.dismiss()
    activityPanel.dismiss()
  }

  const composer = (autoFocus: boolean) => (
    <AlvyComposer
      onSend={handleAsk}
      files={files}
      rejected={rejected}
      onAddFiles={(added) => void add(added)}
      onRemoveFile={remove}
      onStop={stoppable ? () => void stop() : undefined}
      departments={departments}
      department={department}
      onDepartmentChange={selectDepartment}
      autoFocus={autoFocus}
    />
  )

  return (
    <>
      {/* On wide screens it reaches under the gap beside the sidebar, so its history panel meets it as one card.
          Only this page moves: leaving it, the next page simply takes its own place, without a jump.
          `data-dashboard-page`: in light it lies on the same cream ground as the other pages (globals.css). */}
      <main data-dashboard-page="alvy" className="relative isolate flex h-screen min-w-0 flex-1 overflow-hidden bg-page text-fg lg:-ml-2">
        <HoneycombTexture stroke={HONEYCOMB_STROKE[theme]} mask={HONEYCOMB_MASK} />

        {/* No visible title: the sidebar's logo is right beside it. Screen readers still get the page's name. */}
        <h1 className="sr-only">{t("assistantTitle")}</h1>

        <AlvyHistoryPanel
          activities={activities}
          activeId={activeId}
          onSelect={handleSelect}
          onNew={handleNew}
          open={historyPanel.open}
          onToggle={historyPanel.toggle}
        />

        <div className="relative min-h-0 min-w-0 flex-1">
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

              <p className="h-6 text-center text-[16px] text-fg-soft">
                {user && t.rich("greeting", {
                  name: user.name.split(" ")[0],
                  alvy: (chunks: ReactNode) => <strong className="font-semibold text-accent-fg">{chunks}</strong>,
                })}
              </p>
              <h2 className="mt-2 text-center text-[40px] leading-tight font-bold tracking-[-0.03em] text-fg">{t("heading")}</h2>
              <p className="mt-2.5 text-center text-[15px] text-fg-muted">
                {t.rich("intro", { br: () => <br /> })}
              </p>

              <div className="mt-[26px] w-full max-w-[740px]">{composer(false)}</div>

              <p className="mt-5 text-[12.5px] text-fg-subtle">{t("tryAsking")}</p>
              <div className="mt-2.5 flex max-w-[780px] flex-wrap justify-center gap-2.5">
                {SUGGESTIONS.map(({ key, icon: Icon }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleAsk(t(`suggestions.${key}`))}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-line bg-surface dark:bg-[#161618] px-[15px] py-[9px] text-[13.5px] font-medium text-fg transition-colors duration-150 outline-none hover:bg-surface-2 dark:hover:bg-[#222226] focus-visible:ring-2 focus-visible:ring-accent-line/60"
                  >
                    <Icon aria-hidden size={15} className="shrink-0 text-accent-fg" />
                    {t(`suggestions.${key}`)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {started && (
            <div className="absolute inset-0 flex">
              <div className="flex min-w-0 flex-1 flex-col">
                {active && savedId !== null && (
                  <AlvyActivityHeader
                    key={savedId}
                    title={active.title}
                    onRename={(title) => rename(savedId, title)}
                    onDelete={() => {
                      removeActivity(savedId)
                      conversationUrl.clear()
                    }}
                  />
                )}
                <div className="min-h-0 flex-1 overflow-y-auto px-6 pt-6 pb-6">
                  {/* Remounted per activity, so that opening one scrolls to its end. */}
                  <AssistantConversation key={activeId} exchanges={exchanges} active onConfirmAction={confirm} onDismissAction={dismiss} />
                </div>
                <div className="mx-auto w-full max-w-[788px] shrink-0 px-6 pb-4">
                  <AlvyTranscribedNotice recordings={transcribed} onAnalyze={handleAnalyze} onDismiss={dismissTranscribed} />
                  {composer(true)}
                </div>
              </div>
              {active && hasDetails && (
                <AlvyActivityPanel
                  key={savedId ?? "new"}
                  activity={active}
                  open={activityPanel.open}
                  onToggle={activityPanel.toggle}
                  onConfirmTicket={confirm}
                  onDismissTicket={dismiss}
                  onNameSpeakers={nameSpeakers}
                  onOpenIssue={(issueId) => openIssue(issueId)}
                />
              )}
            </div>
          )}
        </div>
      </main>

      {/* Outside `main`, whose isolation would keep them under the sidebar. */}
      <UrlIssueDrawer />
      <FileDropOverlay
        label={t.rich("dropFiles", { alvy: (chunks: ReactNode) => <span className="text-accent-fg">{chunks}</span> })}
        onDrop={add}
      />
    </>
  )
}
