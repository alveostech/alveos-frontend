"use client"

import { useState, type ComponentProps } from "react"
import { Eye, EyeOff } from "lucide-react"
import { useTranslations } from "next-intl"
import { Input } from "./Input"

type PasswordInputProps = Omit<ComponentProps<typeof Input>, "type" | "append">

/** `Input` for passwords, with a button showing what was typed — fewer typos on signup and reset. */
export const PasswordInput = (props: PasswordInputProps) => {
  const t = useTranslations("passwordInput")
  const [visible, setVisible] = useState(false)

  return (
    <Input
      {...props}
      type={visible ? "text" : "password"}
      append={
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? t("hide") : t("show")}
          aria-pressed={visible}
          aria-controls={props.id}
          disabled={props.disabled}
          className="-mr-1 flex size-7 cursor-pointer items-center justify-center rounded text-zinc-500 hover:text-black focus-visible:outline-2 focus-visible:outline-black disabled:cursor-not-allowed dark:text-zinc-400 dark:hover:text-zinc-50 dark:focus-visible:outline-zinc-50"
        >
          {visible ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
        </button>
      }
    />
  )
}
