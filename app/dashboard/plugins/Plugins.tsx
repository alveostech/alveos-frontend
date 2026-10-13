"use client"

import { useState, type ReactNode } from "react"
import { useTranslations } from "next-intl"
import { Info, ShieldCheck } from "lucide-react"
import { Chip } from "@/app/_components/chip/Chip"
import { CodeBlock } from "@/app/_components/code-block/CodeBlock"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { FilterTabs } from "@/app/_components/filter-tabs/FilterTabs"
import { IntegrationCard } from "@/app/_components/integration-card/IntegrationCard"
import { ReportCard } from "@/app/_components/report-card/ReportCard"
import { Table, type TableColumn } from "@/app/_components/table/Table"
import {
  INTEGRATIONS,
  MCP_CLIENTS,
  MCP_SERVER_URL,
  MCP_TOOLS,
  type McpClientId,
  type McpTool,
} from "./plugins-data"

const CLIENT_PANEL_ID = "plugins-mcp-client-panel"

// Tags the step messages use for emphasis and inline code.
const richTags = {
  b: (chunks: ReactNode) => <strong className="font-medium text-black dark:text-zinc-50">{chunks}</strong>,
  code: (chunks: ReactNode) => (
    <code className="rounded bg-black/[.05] px-1 py-0.5 font-mono text-[13px] dark:bg-white/10">{chunks}</code>
  ),
}

/**
 * Plugins mockup: how to connect an AI client to Alveos over MCP, what it can
 * do there, and the integrations to come. Only the copy buttons work.
 */
export const Plugins = () => {
  const t = useTranslations("plugins")
  const [clientId, setClientId] = useState<McpClientId>("CLAUDE_DESKTOP")
  const client = MCP_CLIENTS.find((candidate) => candidate.id === clientId) ?? MCP_CLIENTS[0]

  const toolColumns: TableColumn<McpTool>[] = [
    {
      key: "name",
      header: t("tools.columns.name"),
      accessor: (tool) => <code className="font-mono text-[13px] text-black dark:text-zinc-50">{tool.name}</code>,
    },
    { key: "description", header: t("tools.columns.description"), accessor: (tool) => t(`tools.descriptions.${tool.name}`) },
    {
      key: "access",
      header: t("tools.columns.access"),
      accessor: (tool) =>
        tool.writes ? <Chip tone="warning">{t("tools.writes")}</Chip> : <Chip>{t("tools.reads")}</Chip>,
    },
  ]

  return (
    <DashboardPage title={t("title")}>
      <div className="flex flex-col gap-8">
        <div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{t("intro")}</p>
          <p className="mt-1.5 flex items-center gap-2 text-xs text-zinc-500">
            <Info size={14} className="shrink-0" aria-hidden="true" />
            {t("previewNotice")}
          </p>
        </div>

        <ReportCard title={t("mcp.title")} description={t("mcp.description")}>
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium text-black dark:text-zinc-50">{t("mcp.serverUrl")}</span>
              <div className="max-w-xl">
                <CodeBlock code={MCP_SERVER_URL} label={t("mcp.serverUrl")} inline />
              </div>
            </div>

            <p className="flex items-start gap-2 rounded-lg border border-blue-300 bg-blue-50 px-3 py-2 text-xs text-blue-800 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-300">
              <ShieldCheck size={14} className="mt-px shrink-0" aria-hidden="true" />
              {t("mcp.access")}
            </p>

            <div className="flex flex-col gap-4">
              <FilterTabs
                items={MCP_CLIENTS.map(({ id }) => ({ value: id, label: t(`mcp.clients.${id}`) }))}
                value={clientId}
                onChange={setClientId}
                label={t("mcp.clientsLabel")}
                controls={CLIENT_PANEL_ID}
                className="border-b border-black/8 dark:border-white/[.145]"
              />
              <div id={CLIENT_PANEL_ID} role="tabpanel" className="flex flex-col gap-4">
                <ol className="flex flex-col gap-3">
                  {client.steps.map((step, index) => (
                    <li key={step} className="flex items-start gap-3 text-sm text-zinc-700 dark:text-zinc-300">
                      <span
                        aria-hidden="true"
                        className="flex size-6 shrink-0 items-center justify-center rounded-full border border-black/8 text-xs font-medium tabular-nums dark:border-white/[.145]"
                      >
                        {index + 1}
                      </span>
                      <span className="pt-0.5">{t.rich(`mcp.steps.${step}`, richTags)}</span>
                    </li>
                  ))}
                </ol>
                {client.snippet && (
                  <div className="max-w-xl">
                    <CodeBlock code={client.snippet.code} label={client.snippet.label} />
                  </div>
                )}
                {client.example && (
                  <div className="flex max-w-xl flex-col gap-2">
                    <span className="text-sm text-zinc-700 dark:text-zinc-300">
                      {t("mcp.exampleIn", { client: client.example.label })}
                    </span>
                    <CodeBlock code={client.example.code} label={client.example.label} inline />
                  </div>
                )}
              </div>
            </div>
          </div>
        </ReportCard>

        <section aria-labelledby="plugins-tools-title" className="flex flex-col gap-3">
          <div>
            <h2 id="plugins-tools-title" className="text-sm font-semibold text-black dark:text-zinc-50">
              {t("tools.title")}
            </h2>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{t("tools.description")}</p>
          </div>
          <Table columns={toolColumns} data={MCP_TOOLS} rowKey={(tool) => tool.name} />
        </section>

        <section aria-labelledby="plugins-catalog-title" className="flex flex-col gap-3">
          <div>
            <h2 id="plugins-catalog-title" className="text-sm font-semibold text-black dark:text-zinc-50">
              {t("catalog.title")}
            </h2>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{t("catalog.description")}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {INTEGRATIONS.map((integration) => (
              <IntegrationCard
                key={integration.id}
                name={integration.name}
                description={t(`catalog.descriptions.${integration.id}`)}
                icon={integration.icon}
                badge={<Chip>{t("catalog.comingSoon")}</Chip>}
              />
            ))}
          </div>
        </section>
      </div>
    </DashboardPage>
  )
}
