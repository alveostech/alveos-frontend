import { LayoutList, SquareKanban } from "lucide-react"
import { useTranslations } from "next-intl"
import { SegmentedControl } from "@/app/_components/segmented-control/SegmentedControl"
import type { IssueLayout } from "@/app/_lib/issues/types"

type IssueLayoutSwitchProps = {
  value: IssueLayout
  onChange: (layout: IssueLayout) => void
}

/** Board or list, as two icon-only options; their names show as tooltips. */
export const IssueLayoutSwitch = ({ value, onChange }: IssueLayoutSwitchProps) => {
  const t = useTranslations("issueLayoutSwitch")
  return (
    <SegmentedControl<IssueLayout>
      label={t("label")}
      iconOnly
      value={value}
      onChange={onChange}
      items={[
        { value: "board", label: t("board"), icon: SquareKanban },
        { value: "list", label: t("list"), icon: LayoutList },
      ]}
    />
  )
}
