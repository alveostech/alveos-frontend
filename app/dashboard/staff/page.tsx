"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { STAFF_TABS } from "./_tabs/tab-items"

const StaffPage = () => {
  const router = useRouter()

  useEffect(() => {
    // the first tab
    router.replace(STAFF_TABS[0].href)
  }, [router])

  return null
}

export default StaffPage
