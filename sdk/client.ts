import { AxiosRequestConfig } from "axios"
import { Api } from "./api"

const axiosConfig: AxiosRequestConfig = {
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000",
  validateStatus: () => true,
  withCredentials: true,
}

const client = new Api(axiosConfig)

// The API writes emails in the language in use, which the root layout puts on <html lang>
client.instance.interceptors.request.use((config) => {
  if (typeof document !== "undefined" && document.documentElement.lang) {
    config.headers.set("Accept-Language", document.documentElement.lang)
  }
  return config
})

export default client
