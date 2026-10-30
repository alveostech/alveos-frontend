import { AssistantCard } from "./AssistantCard"
import { FirstRepliesCard } from "./FirstRepliesCard"
import { OpenedSolvedCard } from "./OpenedSolvedCard"
import { OpenIssuesCard } from "./OpenIssuesCard"
import { RequestSourcesCard } from "./RequestSourcesCard"
import { WeeklyProposalsCard } from "./WeeklyProposalsCard"

// Three columns on wide screens (assistant | chart | stats), one column below.
export const HomeGrid = () => (
  <div className="grid grid-cols-1 gap-4 xl:min-h-[840px] xl:grid-cols-[1fr_1.15fr_1fr] xl:grid-rows-[auto_1fr_auto]">
    <AssistantCard className="xl:col-start-1 xl:row-span-3 xl:row-start-1" />
    <OpenedSolvedCard className="xl:col-start-2 xl:row-span-2 xl:row-start-1" />
    <OpenIssuesCard className="xl:col-start-3 xl:row-start-1" />
    <FirstRepliesCard className="xl:col-start-3 xl:row-start-2" />
    <RequestSourcesCard className="xl:col-start-2 xl:row-start-3" />
    <WeeklyProposalsCard className="xl:col-start-3 xl:row-start-3" />
  </div>
)
