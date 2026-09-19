"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

const OrganizationPage = () => {
  const router = useRouter()

  useEffect(() => {
    router.replace("/dashboard/organization/users")
  }, [router])

  return null
}

export default OrganizationPage
