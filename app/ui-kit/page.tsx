import { notFound } from "next/navigation"
import { UIKitGallery } from "./UIKitGallery"

const UIKitPage = () => {
  if (process.env.NODE_ENV === "production") {
    notFound()
  }

  return <UIKitGallery />
}

export default UIKitPage
