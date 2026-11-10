"use client"

import { useEffect, useState } from "react"
import { Pencil, Plus } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import client from "@/sdk/client"
import { NUMERIC_DATE } from "@/i18n/config"
import { type AiModelPriceItem, USD_PRICE } from "@/app/_lib/staff/ai-prices"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { Table, TableColumn } from "@/app/_components/table/Table"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { Chip } from "@/app/_components/chip/Chip"
import { Button } from "@/app/_components/button/Button"
import { AiModelPriceModal } from "@/app/_components/ai-model-price-modal/AiModelPriceModal"
import { Toast, useToast } from "@/app/_components/toast/Toast"

/**
 * What each AI model costs: every model priced or used, its current price and the calls still without a
 * cost. A price applies from when it's saved; it also prices the model's calls that had none.
 */
const StaffPricesPage = () => {
  const t = useTranslations("staff.prices")
  const format = useFormatter()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [models, setModels] = useState<AiModelPriceItem[] | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)

  // Kept apart from the open flag, so the modal keeps its content through the exit animation.
  const [editing, setEditing] = useState<AiModelPriceItem | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const { toast, show: showToast, dismiss: dismissToast } = useToast()

  useEffect(() => {
    let cancelled = false

    void Promise.resolve()
      .then(() => {
        setLoading(true)
        setError(false)
        return client.staff.listAiModelPrices({})
      })
      .then(({ status, data }) => {
        if (cancelled) {
          return
        }
        if (status !== 200) {
          setError(true)
          return
        }
        setModels(data.items)
      })
      .catch(() => {
        if (!cancelled) {
          setError(true)
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const openModal = (model: AiModelPriceItem | null) => {
    setEditing(model)
    setModalOpen(true)
  }

  const usd = (value: number | null | undefined) =>
    value === null || value === undefined ? <span className="text-fg-subtle">—</span> : format.number(value, USD_PRICE)

  const columns: TableColumn<AiModelPriceItem>[] = [
    {
      key: "modelId",
      header: t("columns.model"),
      accessor: (model) => (
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate font-mono text-[13px]">{model.modelId}</span>
          {!model.price && <Chip tone="warning">{t("unpriced")}</Chip>}
        </div>
      ),
    },
    { key: "input", header: t("columns.input"), accessor: (model) => <span className="tabular-nums">{usd(model.price?.inputUsdPerMTok)}</span> },
    { key: "output", header: t("columns.output"), accessor: (model) => <span className="tabular-nums">{usd(model.price?.outputUsdPerMTok)}</span> },
    { key: "audio", header: t("columns.audio"), accessor: (model) => <span className="tabular-nums">{usd(model.price?.audioUsdPerMinute)}</span> },
    {
      key: "calls",
      header: t("columns.calls"),
      accessor: (model) => (
        <div className="flex flex-col">
          <span className="tabular-nums">{format.number(model.calls)}</span>
          {model.unpricedCalls > 0 && (
            <span className="text-xs text-amber-700 dark:text-amber-400">{t("unpricedCalls", { count: model.unpricedCalls })}</span>
          )}
        </div>
      ),
    },
    {
      key: "since",
      header: t("columns.since"),
      accessor: (model) =>
        model.price ? (
          <div className="flex flex-col">
            <span className="whitespace-nowrap tabular-nums">{format.dateTime(new Date(model.price.creationTimestamp), NUMERIC_DATE)}</span>
            <span className="text-xs text-fg-muted">{model.price.author?.name ?? t("deletedAccount")}</span>
          </div>
        ) : (
          <span className="text-fg-subtle">—</span>
        ),
    },
    {
      key: "actions",
      header: "",
      accessor: (model) => (
        <Button
          variant="ghost"
          size="sm"
          square
          icon={Pencil}
          aria-label={t("edit", { model: model.modelId })}
          onClick={() => openModal(model)}
        />
      ),
    },
  ]

  if (loading && models === null) {
    return showLoadingSkeleton ? <Skeleton count={4} /> : null
  }

  if (error) {
    return <p className="text-sm text-red-600 dark:text-red-400">{t("loadError")}</p>
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <p className="text-sm text-fg-muted">{t("intro")}</p>
        <Button size="sm" icon={Plus} onClick={() => openModal(null)} className="ml-auto">
          {t("add")}
        </Button>
      </div>
      <Table
        columns={columns}
        data={models ?? []}
        rowKey={(model) => model.modelId}
        emptyMessage={t("empty")}
        loading={showLoadingSkeleton}
      />
      <AiModelPriceModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        model={editing}
        onSaved={({ modelId, pricedCalls }) => {
          setReloadKey((key) => key + 1)
          showToast(pricedCalls > 0 ? t("savedAndPriced", { model: modelId, count: pricedCalls }) : t("saved", { model: modelId }))
        }}
      />
      <Toast toast={toast} onDismiss={dismissToast} />
    </>
  )
}

export default StaffPricesPage
