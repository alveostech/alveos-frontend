"use client"

import { useId, useState } from "react"
import { useTranslations } from "next-intl"
import { SwitchButton } from "@/app/_components/input/Switch"

export const AutoDraftToggle = ({ initialChecked }: { initialChecked: boolean }) => {
  const t = useTranslations("home.assistant")
  const [checked, setChecked] = useState(initialChecked)
  const labelId = useId()
  const descriptionId = useId()

  return (
    <div className="flex items-center gap-3 rounded-2xl bg-[#1f1f22] px-3 py-2.5">
      <div className="flex min-w-0 flex-1 flex-col text-[13px]">
        <span id={labelId} className="font-medium text-[#e4e4e7]">{t("autoDraft")}</span>
        <span id={descriptionId} className="text-xs text-[#a1a1aa]">{t("autoDraftHint")}</span>
      </div>
      <SwitchButton
        tone="accent"
        checked={checked}
        onChange={setChecked}
        labelledBy={labelId}
        describedBy={descriptionId}
      />
    </div>
  )
}
