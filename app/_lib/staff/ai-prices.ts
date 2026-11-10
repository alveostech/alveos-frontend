import type client from "@/sdk/client"

/** A model as the staff's price list returns it: its current price (null: never priced), and its history. */
export type AiModelPriceItem = Awaited<ReturnType<typeof client.staff.listAiModelPrices>>["data"]["items"][number]

export type AiModelPrice = AiModelPriceItem["history"][number]

/** Prices are fractions of a cent per million tokens at times: up to 6 decimals, as the API stores them. */
export const USD_PRICE = { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 6 } as const

/** What someone types in a price field, as a number: a comma works as the decimal point. Null if it isn't one. */
export const parseUsd = (value: string) => {
  const normalized = value.trim().replace(",", ".")
  if (!/^\d+(\.\d+)?$/.test(normalized)) {
    return null
  }
  return Number(normalized)
}
