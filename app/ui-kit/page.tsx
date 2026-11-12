import { notFound } from "next/navigation"
import { ToastProvider } from "@/app/_components/toast/Toast"
import { UIKitGallery } from "./UIKitGallery"

const UIKitPage = () => {
  if (process.env.NODE_ENV === "production") {
    notFound()
  }

  return (
    <ToastProvider>
      <UIKitGallery />
    </ToastProvider>
  )
}

export default UIKitPage
