"use client"

import { useState, type FormEvent } from "react"
import { Save } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Input } from "@/app/_components/input/Input"
import { NUMERIC_DATE_TIME } from "@/i18n/config"
import { type AiModelPriceItem, USD_PRICE, parseUsd } from "@/app/_lib/staff/ai-prices"
import client from "@/sdk/client"

const FORM_ID = "ai-model-price-form"

// as the API's limits: above any real model's price
const MAX_USD_PER_MTOK = 1000
const MAX_USD_PER_MINUTE = 100

type AiModelPriceModalProps = {
  open: boolean
  onClose: () => void
  /** The model to price; null to price a model by its id, before it's been used. */
  model: AiModelPriceItem | null
  /** After the price was saved, with the calls it priced; the modal closes itself. */
  onSaved: (result: { modelId: string, pricedCalls: number }) => void
}

const priceText = (value: number | null | undefined) => (value === null || value === undefined ? "" : String(value))

/**
 * Sets a model's price from now on, with its past prices below. Calls already priced keep their cost;
 * the model's calls without one are priced at the new price.
 */
export const AiModelPriceModal = ({ open, onClose, model, onSaved }: AiModelPriceModalProps) => {
  const t = useTranslations("aiModelPriceModal")
  const format = useFormatter()
  const [modelId, setModelId] = useState("")
  const [input, setInput] = useState("")
  const [output, setOutput] = useState("")
  const [audio, setAudio] = useState("")
  const [showErrors, setShowErrors] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(false)

  // Reset the form on each opening, to the model's current price (the modal stays mounted between openings).
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setModelId(model?.modelId ?? "")
      setInput(priceText(model?.price?.inputUsdPerMTok))
      setOutput(priceText(model?.price?.outputUsdPerMTok))
      setAudio(priceText(model?.price?.audioUsdPerMinute))
      setShowErrors(false)
      setSaveError(false)
    }
  }

  const inputUsd = parseUsd(input)
  const outputUsd = parseUsd(output)
  // optional: only transcription models are billed by the minute
  const audioUsd = audio.trim() === "" ? null : parseUsd(audio)
  const tokenPriceError = (value: number | null) =>
    value === null ? t("errors.invalid") : value > MAX_USD_PER_MTOK && t("errors.tooHigh", { max: MAX_USD_PER_MTOK })

  const modelIdError = showErrors && !modelId.trim() && t("errors.modelRequired")
  const inputError = showErrors && tokenPriceError(inputUsd)
  const outputError = showErrors && tokenPriceError(outputUsd)
  const audioInvalid = audio.trim() !== "" && audioUsd === null
  const audioError = showErrors && (audioInvalid ? t("errors.invalid") : (audioUsd ?? 0) > MAX_USD_PER_MINUTE && t("errors.tooHigh", { max: MAX_USD_PER_MINUTE }))

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const valid = modelId.trim() !== ""
      && inputUsd !== null && inputUsd <= MAX_USD_PER_MTOK
      && outputUsd !== null && outputUsd <= MAX_USD_PER_MTOK
      && !audioInvalid && (audioUsd ?? 0) <= MAX_USD_PER_MINUTE
    if (!valid) {
      setShowErrors(true)
      return
    }
    setSaving(true)
    setSaveError(false)
    void client.staff
      .setAiModelPrice({ modelId: modelId.trim(), inputUsdPerMTok: inputUsd, outputUsdPerMTok: outputUsd, audioUsdPerMinute: audioUsd })
      .then(({ status, data }) => {
        if (status !== 200) {
          setSaveError(true)
          return
        }
        onSaved({ modelId: data.modelId, pricedCalls: data.pricedCalls })
        onClose()
      })
      .catch(() => setSaveError(true))
      .finally(() => setSaving(false))
  }

  const history = model?.history ?? []

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title={model ? t("titleFor", { model: model.modelId }) : t("titleNew")}
      description={t("description")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            {t("cancel")}
          </Button>
          <Button type="submit" form={FORM_ID} icon={Save} loading={saving}>
            {t("save")}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        {!model && (
          <Input
            id="ai-model-price-model"
            label={t("modelId")}
            caption={t("modelIdCaption")}
            required
            maxLength={255}
            value={modelId}
            onChange={(event) => setModelId(event.target.value)}
            error={modelIdError}
          />
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            id="ai-model-price-input"
            inputMode="decimal"
            label={t("input")}
            required
            prepend="$"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            error={inputError}
          />
          <Input
            id="ai-model-price-output"
            inputMode="decimal"
            label={t("output")}
            required
            prepend="$"
            value={output}
            onChange={(event) => setOutput(event.target.value)}
            error={outputError}
          />
        </div>
        <Input
          id="ai-model-price-audio"
          inputMode="decimal"
          label={t("audio")}
          caption={t("audioCaption")}
          prepend="$"
          value={audio}
          onChange={(event) => setAudio(event.target.value)}
          error={audioError}
        />
        {model && model.unpricedCalls > 0 && (
          <p className="text-sm text-fg-muted">{t("unpricedNote", { count: model.unpricedCalls })}</p>
        )}
        {saveError && <p className="text-sm text-red-600 dark:text-red-400">{t("errors.failed")}</p>}
      </form>

      {history.length > 0 && (
        <section className="mt-6">
          <h3 className="mb-2 text-sm font-medium text-fg">{t("history")}</h3>
          <ul className="divide-y divide-black/8 rounded-lg border border-black/8 text-sm dark:divide-line dark:border-line">
            {history.map((price) => (
              <li key={price.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-3 py-2">
                <span className="tabular-nums text-fg">
                  {t("historyPrice", {
                    input: format.number(price.inputUsdPerMTok, USD_PRICE),
                    output: format.number(price.outputUsdPerMTok, USD_PRICE),
                  })}
                  {price.audioUsdPerMinute !== null && ` · ${t("historyAudio", { audio: format.number(price.audioUsdPerMinute, USD_PRICE) })}`}
                </span>
                <span className="text-xs text-fg-muted">
                  {format.dateTime(new Date(price.creationTimestamp), NUMERIC_DATE_TIME)}
                  {" · "}
                  {price.author?.name ?? t("deletedAccount")}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Modal>
  )
}
