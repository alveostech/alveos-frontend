import { AssistantCard } from "./AssistantCard"
import { FirstRepliesCard } from "./FirstRepliesCard"
import { NeedsYouCard } from "./NeedsYouCard"
import { OpenedSolvedCard } from "./OpenedSolvedCard"
import { OpenIssuesCard } from "./OpenIssuesCard"
import { RequestSourcesCard } from "./RequestSourcesCard"
import { WeeklyProposalsCard } from "./WeeklyProposalsCard"

// Three columns on wide screens, grouped by meaning:
//   needs you        | first replies | assistant         <- what to do now
//   opened vs solved | sources       | assistant         <- ticket volume
//   opened vs solved | open issues   | weekly proposals  <- (volume) | what Alveos did
// The middle row takes the slack, so the chart grows instead of leaving holes.
// The assistant is capped at the viewport minus what sits above the grid (92px: header + main top padding)
// and a 16px bottom gap, so it is always whole on the first screen.
// One column below, in source order (the assistant follows "needs you").
const GRID_AREAS =
  "xl:[grid-template-areas:'needs_first_assist'_'opened_sources_assist'_'opened_open_weekly'] xl:grid-rows-[auto_1fr_auto]"

export const HomeGrid = () => (
  <div className={`grid grid-cols-1 gap-4 xl:grid-cols-[1fr_1fr_360px] ${GRID_AREAS}`}>
    <NeedsYouCard className="xl:[grid-area:needs]" />
    <AssistantCard className="xl:max-h-[calc(100dvh-108px)] xl:[grid-area:assist]" />
    <FirstRepliesCard className="xl:[grid-area:first]" />
    <OpenedSolvedCard className="xl:[grid-area:opened]" />
    {/* Keeps its own height: it holds one figure, so stretching it to its row-mate only adds a hole */}
    <OpenIssuesCard className="self-start xl:[grid-area:open]" />
    <RequestSourcesCard className="xl:[grid-area:sources]" />
    <WeeklyProposalsCard className="xl:[grid-area:weekly]" />
  </div>
)
