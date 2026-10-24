import { redirect } from "next/navigation"
import { ISSUES_TABS } from "./_tabs/tab-items"

const IssuesPage = () => redirect(ISSUES_TABS[0].href)

export default IssuesPage
