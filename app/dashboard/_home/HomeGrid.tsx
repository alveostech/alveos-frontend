import { AssistantCard } from "./AssistantCard"
import { FirstRepliesCard } from "./FirstRepliesCard"
import { NeedsYouCard } from "./NeedsYouCard"
import { OpenedSolvedCard } from "../insights/OpenedSolvedCard"
import { OpenIssuesCard } from "../insights/OpenIssuesCard"
import { WeeklyProposalsCard } from "../insights/WeeklyProposalsCard"

// Three columns on wide screens, grouped by meaning:
//   needs you        | first replies | assistant         <- what to do now
//   opened vs solved | open issues   | assistant         <- ticket volume
//   opened vs solved | open issues   | weekly proposals  <- (volume) | what Alveos did
// The middle row takes the slack, so the chart grows instead of leaving holes.
// The assistant is capped at the viewport minus what sits above the grid (86px: header + main top padding)
// and a 16px bottom gap, so it is always whole on the first screen.
// One column below, in source order (the assistant follows "needs you").
const GRID_AREAS =
  "xl:[grid-template-areas:'needs_first_assist'_'opened_open_assist'_'opened_open_weekly'] xl:grid-rows-[auto_1fr_auto]"

export const HomeGrid = () => (
  <div className={`grid grid-cols-1 gap-4 xl:grid-cols-[1fr_1fr_360px] ${GRID_AREAS}`}>
    <NeedsYouCard className="xl:[grid-area:needs]" />
    <AssistantCard className="xl:max-h-[calc(100dvh-102px)] xl:[grid-area:assist]" />
    <FirstRepliesCard className="xl:[grid-area:first]" />
    <OpenedSolvedCard className="xl:[grid-area:opened]" />
    <OpenIssuesCard className="xl:[grid-area:open]" />
    <WeeklyProposalsCard className="xl:[grid-area:weekly]" />
  </div>
)
