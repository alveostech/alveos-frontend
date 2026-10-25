"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

const OrganizationPage = () => {
  const router = useRouter()

  useEffect(() => {
    // the first tab
    router.replace("/dashboard/organization/departments")
  }, [router])

  return null
}

export default OrganizationPage
