import { useId, type ReactNode } from "react"

type DashboardCardProps = {
  title: string
  /** Before the title — an 18px lucide icon, or a badge. */
  icon?: ReactNode
  /** On the right of the title row, e.g. an outline circle `Button`. */
  action?: ReactNode
  /** Grid placement and the like; the card itself stays the same. */
  className?: string
  children: ReactNode
}

/** A dark, rounded tile of the home dashboard grid. Dark-only for now. */
export const DashboardCard = ({ title, icon, action, className = "", children }: DashboardCardProps) => {
  const titleId = useId()

  return (
    <section
      aria-labelledby={titleId}
      className={`flex min-w-0 flex-col gap-3 rounded-[26px] border border-[#26262a] bg-[#1a1a1d] px-[22px] py-5 ${className}`}
    >
      <div className="flex items-center gap-2.5 text-[15.5px] font-medium text-[#ececec]">
        {icon && <span className="flex shrink-0 text-[#d4d4d8]">{icon}</span>}
        <h2 id={titleId}>{title}</h2>
        {action && <div className="ml-auto">{action}</div>}
      </div>
      {children}
    </section>
  )
}
