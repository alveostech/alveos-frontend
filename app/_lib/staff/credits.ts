import type client from "@/sdk/client"

/** An organization's AI credits this month, as the API counts them. */
export type OrganizationCredits = Awaited<ReturnType<typeof client.organizations.getOrganizationCredits>>["data"]

export type CreditGrant = Awaited<ReturnType<typeof client.staff.listOrganizationCreditGrants>>["data"]["items"][number]

/** When this month's credits start again: the first day of the next month, UTC, like the API's period. */
export const creditsResetOn = ({ since }: Pick<OrganizationCredits, "since">) => {
  const start = new Date(since)
  return new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1))
}
