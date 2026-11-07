// Kept out of SidebarAlvy ("use client"): a Server Component importing a constant from a client module gets a
// client reference, not the string — redirect() would then build a URL out of the function's source.
export const ALVY_HREF = "/dashboard/alvy"
