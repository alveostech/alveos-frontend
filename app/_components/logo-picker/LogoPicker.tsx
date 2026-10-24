"use client"

import { useRef, useState } from "react"
import Image from "next/image"
import { ImageUp, X } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"

const ACCEPTED_TYPES = "image/png,image/svg+xml,image/jpeg,image/webp"
const MAX_SIZE_MB = 2

type LogoPickerProps = {
  /** The logo as an image URL (a data URL for a picked file); null shows the name's initial. */
  value: string | null
  onChange: (value: string | null) => void
  /** Whose logo it is: its initial stands in while there's none, and names the preview. */
  name: string
}

/**
 * Picks a logo image: a preview (or the name's initial), Upload / Replace and
 * Remove. The picked file is read into a data URL; uploading it is up to the caller.
 */
export const LogoPicker = ({ value, onChange, name }: LogoPickerProps) => {
  const t = useTranslations("logoPicker")
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [tooLarge, setTooLarge] = useState(false)

  const pick = (file: File | undefined) => {
    if (!file) {
      return
    }
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      setTooLarge(true)
      return
    }
    setTooLarge(false)
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onChange(reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-4">
        <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-dashed border-black/15 bg-black/[.02] text-xl font-semibold text-zinc-500 dark:border-white/20 dark:bg-white/[.03]">
          {value
            ? <Image src={value} alt={t("previewAlt", { name })} width={64} height={64} unoptimized className="size-full object-contain" />
            : (name.trim()[0] ?? "").toUpperCase()}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" icon={ImageUp} onClick={() => fileInputRef.current?.click()}>
            {value ? t("replace") : t("upload")}
          </Button>
          {value && (
            <Button variant="ghost" size="sm" icon={X} onClick={() => onChange(null)}>
              {t("remove")}
            </Button>
          )}
        </div>
        {/* no shared file field yet (FileInput is deferred in the KB): a hidden native input behind the button */}
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_TYPES}
          hidden
          onChange={(event) => {
            pick(event.target.files?.[0])
            event.target.value = ""
          }}
        />
      </div>
      <p className={`text-xs ${tooLarge ? "text-red-600 dark:text-red-400" : "text-zinc-500 dark:text-zinc-400"}`}>
        {tooLarge ? t("tooLarge", { size: MAX_SIZE_MB }) : t("hint", { size: MAX_SIZE_MB })}
      </p>
    </div>
  )
}
