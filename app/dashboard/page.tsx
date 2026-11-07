import { redirect } from "next/navigation"
import { ALVY_HREF } from "./_sidebar/alvyHref"

// No home: the dashboard opens on Alvy.
const Page = () => redirect(ALVY_HREF)

export default Page
