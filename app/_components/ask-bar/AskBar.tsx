"use client"

import { FormEvent, useState } from "react"
import { ArrowUp, Mic, Paperclip, Sparkle } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"

type AskBarProps = {
  placeholder?: string
  onAsk?: (question: string) => void
  onAttach?: () => void
}

/** A pill-shaped prompt for the assistant, with attachment, dictation and send. Dark-only for now. */
export const AskBar = ({ placeholder, onAsk, onAttach }: AskBarProps) => {
  const t = useTranslations("askBar")
  const [question, setQuestion] = useState("")

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const trimmed = question.trim()
    if (!trimmed) {
      return
    }
    onAsk?.(trimmed)
    setQuestion("")
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex h-12 shrink-0 items-center gap-2.5 rounded-full bg-[#232327] pr-1.5 pl-4 text-[13.5px] focus-within:ring-2 focus-within:ring-[#f6e04a]/40"
    >
      <Sparkle size={17} strokeWidth={1.8} className="shrink-0 text-[#a16207]" aria-hidden />
      <input
        value={question}
        onChange={(event) => setQuestion(event.target.value)}
        placeholder={placeholder ?? t("placeholder")}
        aria-label={placeholder ?? t("placeholder")}
        className="min-w-0 flex-1 bg-transparent text-[#e4e4e7] outline-none placeholder:text-[#71717a]"
      />
      <Mic size={17} strokeWidth={1.8} className="shrink-0 text-[#71717a]" aria-hidden />
      <Button
        variant="outline"
        size="md"
        square
        pill
        icon={Paperclip}
        aria-label={t("attach")}
        onClick={onAttach}
        className="shrink-0 border-transparent! text-[#71717a]! hover:text-[#d4d4d8]!"
      />
      {question.trim() && (
        <Button type="submit" variant="accent" size="sm" pill aria-label={t("send")} className="size-7! shrink-0 p-0!">
          <ArrowUp size={18} aria-hidden />
        </Button>
      )}
    </form>
  )
}
