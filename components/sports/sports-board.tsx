"use client"

import Link from "next/link"
import { useMemo } from "react"
import { MatchRow } from "@/components/sports/match-row"
import { useSportsCatalog } from "@/components/sports/use-sports-catalog"
import { SetupNotice } from "@/components/game/setup-notice"
import { pageClasses } from "@/components/ui/page"
import { cn } from "@/lib/cn"
import type { SportsCatalog } from "@/lib/sports/types"

function tomorrowISO() {
  const now = new Date()
  now.setDate(now.getDate() + 1)
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`
}

export function SportsBoard({
  catalog: initial,
  error,
  sport,
  live,
  league,
  day,
  hero,
}: {
  catalog: SportsCatalog | null
  error?: string | null
  code?: "config" | "schema" | "error" | null
  sport?: string | null
  live?: boolean
  league?: string | null
  day?: string | null
  hero?: React.ReactNode
}) {
  const { catalog } = useSportsCatalog(initial, { sport, live, league, day, intervalMs: 10000 })
  const sports = catalog?.sports ?? []
  const events = catalog?.events ?? []
  const counts = catalog?.counts ?? { live: catalog?.liveCount ?? 0, football: 0, premierLeague: 0, laLiga: 0 }

  const grouped = useMemo(() => {
    const map = new Map<string, typeof events>()
    for (const event of events) {
      const key = event.leagueName
      const list = map.get(key) ?? []
      list.push(event)
      map.set(key, list)
    }
    return [...map.entries()]
  }, [events])

  if (!catalog && error) {
    return (
      <div className={pageClasses({ width: "lg", className: "py-10" })}>
        <SetupNotice />
      </div>
    )
  }

  const tomorrow = tomorrowISO()

  const title = live
    ? "Live now"
    : league === "premier_league"
      ? "Premier League"
      : league === "la_liga"
        ? "La Liga"
        : day === "today"
          ? "Today"
          : day === tomorrow
            ? "Tomorrow"
          : sport
            ? sports.find((item) => item.id === sport)?.name ?? "Sports"
            : "All sports"

  return (
    <div className={pageClasses({ width: "lg", tight: true, className: "relative" })}>
      {hero}

      <nav aria-label="Filter matches" className="scroll-thin -mx-[var(--page-gutter)] flex gap-2 overflow-x-auto px-[var(--page-gutter)] pb-2">
        <Chip href="/" active={!sport && !live && !league && !day}>
          All
        </Chip>
        <Chip href="/?live=1" active={Boolean(live)} hot>
          Live {counts.live}
        </Chip>
        <Chip href="/?day=today" active={day === "today"}>
          Today
        </Chip>
        <Chip href={`/?day=${tomorrow}`} active={day === tomorrow}>
          Tomorrow
        </Chip>
        <Chip href="/?league=premier_league" active={league === "premier_league"}>
          Premier League
        </Chip>
        <Chip href="/?league=la_liga" active={league === "la_liga"}>
          La Liga
        </Chip>
        {sports.map((item) => (
          <Chip key={item.id} href={`/?sport=${item.id}`} active={sport === item.id && !live && !league && !day}>
            {item.name}
          </Chip>
        ))}
      </nav>

      <div className="flex items-baseline justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--text)]">{title}</h1>
        <p className="text-sm text-[var(--muted)]">
          {events.length} {events.length === 1 ? "match" : "matches"}
        </p>
      </div>

      {grouped.length === 0 && (
        <div className="rounded-[24px] border border-[var(--line)] bg-white p-5 text-sm leading-6 text-[var(--muted)] shadow-[var(--shadow)]">
          No matches here right now. Try another filter.
        </div>
      )}

      {grouped.map(([leagueName, leagueEvents]) => (
        <section key={leagueName} className="grid gap-3">
          <div className="flex items-center gap-2 px-0.5">
            <span className="h-4 w-1 rounded-full bg-[var(--sporty)]" />
            <h2 className="text-sm font-bold tracking-wide text-[var(--text)]">{leagueName}</h2>
            <span className="text-xs text-[var(--muted)]">{leagueEvents.length}</span>
          </div>
          <div className="grid items-start gap-3.5 md:grid-cols-2">
            {leagueEvents.map((event) => (
              <MatchRow key={event.id} event={event} />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

function Chip({ href, active, hot, children }: { href: string; active: boolean; hot?: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={cn(
        "shrink-0 rounded-full px-4 py-2 text-sm font-semibold shadow-[var(--shadow)] transition",
        active && "bg-[var(--sporty)] text-white shadow-[0_8px_18px_rgba(227,27,35,0.28)]",
        !active && hot && "bg-[#ffe8ea] text-[var(--sporty)]",
        !active && !hot && "bg-white text-[var(--text)]",
      )}
    >
      {children}
    </Link>
  )
}
