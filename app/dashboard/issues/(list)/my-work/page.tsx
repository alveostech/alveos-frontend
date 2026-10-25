import { UrlIssueDrawer } from "@/app/_components/issue-detail/UrlIssueDrawer"
import { MyWorkFilters } from "./MyWorkFilters"
import { MyWorkList } from "./MyWorkList"

const MyWorkPage = () => (
  <div className="flex flex-col gap-4">
    <MyWorkFilters />
    <MyWorkList />
    <UrlIssueDrawer />
  </div>
)

export default MyWorkPage
