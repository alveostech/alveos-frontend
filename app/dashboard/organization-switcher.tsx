"use client";

import { useState } from "react";
import { useOrganization } from "@/app/_providers/organization-provider";

export function OrganizationSwitcher() {
  const { loading, memberships, activeOrganizationId, setActiveOrganizationId } =
    useOrganization();
  const [open, setOpen] = useState(false);

  if (loading) {
    return (
      <div className="h-9 w-40 animate-pulse rounded bg-black/[.05] dark:bg-white/[.1]" />
    );
  }

  const active = memberships.find((m) => m.organizationId === activeOrganizationId);

  if (!active) {
    return (
      <p className="text-sm text-zinc-500">No organization</p>
    );
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded border border-black/[.08] bg-white px-3 py-2 text-sm text-black dark:border-white/[.145] dark:bg-black dark:text-zinc-50"
      >
        <span className="font-medium">{active.organization.name}</span>
        <span className="text-xs text-zinc-500">{active.role}</span>
      </button>

      {open && (
        <div className="absolute right-0 z-10 mt-1 w-56 rounded border border-black/[.08] bg-white py-1 shadow-lg dark:border-white/[.145] dark:bg-black">
          {memberships.map((m) => (
            <button
              key={m.organizationId}
              type="button"
              onClick={() => {
                setActiveOrganizationId(m.organizationId);
                setOpen(false);
              }}
              className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-black/[.05] dark:hover:bg-white/[.1] ${
                m.organizationId === activeOrganizationId
                  ? "text-black dark:text-zinc-50"
                  : "text-zinc-600 dark:text-zinc-400"
              }`}
            >
              <span>{m.organization.name}</span>
              <span className="text-xs text-zinc-500">{m.role}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
