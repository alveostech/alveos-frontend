import { AxiosRequestConfig } from "axios"
import { Api } from "./api"

const axiosConfig: AxiosRequestConfig = {
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000",
  validateStatus: () => true,
  withCredentials: true,
}

const client = new Api(axiosConfig)

export default client
