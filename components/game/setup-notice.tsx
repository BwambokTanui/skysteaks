"use client"

import { Button } from "@/components/ui/button"
import { Panel } from "@/components/ui/panel"

/** Shown to visitors when the database is unreachable or not set up. Details are in the server logs. */
export function SetupNotice() {
  return (
    <Panel className="grid justify-items-start gap-4 p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--text)]">We’ll be right back</h1>
        <p className="mt-2 text-sm leading-6 text-[var(--muted)]">SkySteaks can’t load right now. Your account and credits are safe.</p>
      </div>
      <Button type="button" onClick={() => window.location.reload()}>
        Try again
      </Button>
    </Panel>
  )
}
