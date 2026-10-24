import { MyWorkFilters } from "./MyWorkFilters"
import { MyWorkList } from "./MyWorkList"

const MyWorkPage = () => (
  <div className="flex flex-col gap-4">
    <MyWorkFilters />
    <MyWorkList />
  </div>
)

export default MyWorkPage
