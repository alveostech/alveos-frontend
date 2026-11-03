import { AssistantCard } from "./AssistantCard"
import { FirstRepliesCard } from "./FirstRepliesCard"
import { NeedsYouCard } from "./NeedsYouCard"
import { OpenedSolvedCard } from "./OpenedSolvedCard"
import { OpenIssuesCard } from "./OpenIssuesCard"
import { RequestSourcesCard } from "./RequestSourcesCard"
import { WeeklyProposalsCard } from "./WeeklyProposalsCard"

// Three columns on wide screens (chart + sources | needs you + stats | assistant + proposals).
// One column below, where the wrappers dissolve and the assistant follows "needs you".
// 139px is what the page keeps around the grid (75px header + 64px main padding), so the assistant ends with the screen.
export const HomeGrid = () => (
  <div className="grid grid-cols-1 gap-4 xl:min-h-[840px] xl:grid-cols-[1.15fr_1fr_1fr]">
    <div className="contents min-w-0 flex-col gap-4 xl:flex">
      <OpenedSolvedCard className="xl:flex-1" />
      <RequestSourcesCard />
    </div>
    <div className="contents min-w-0 flex-col gap-4 xl:flex">
      <NeedsYouCard className="order-first" />
      <OpenIssuesCard />
      <FirstRepliesCard className="xl:flex-1" />
    </div>
    <div className="contents min-w-0 flex-col gap-4 xl:flex">
      <AssistantCard className="order-first xl:h-[calc(100dvh-139px)] xl:min-h-[620px]" />
      <WeeklyProposalsCard />
    </div>
  </div>
)
