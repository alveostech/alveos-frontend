import { useState } from "react"
import { useRouter } from "next/navigation"
import client from "@/sdk/client"

/** Signs out and goes to the login page; `loggingOut` while the request runs. */
export const useLogout = () => {
  const router = useRouter()
  const [loggingOut, setLoggingOut] = useState(false)

  const logout = async() => {
    setLoggingOut(true)
    await client.auth.logout({})
    router.push("/login")
    router.refresh()
  }

  return { logout, loggingOut }
}
