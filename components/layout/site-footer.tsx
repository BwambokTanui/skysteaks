import Link from "next/link"

export function SiteFooter() {
  return (
    <footer className="mx-auto grid w-full max-w-5xl gap-2 px-[var(--page-gutter)] py-6 text-xs leading-5 text-[var(--muted)]">
      <p>
        <strong className="text-[var(--text)]">Play money only.</strong> Credits are free, have no cash value, and can’t be deposited, withdrawn or
        exchanged. For adults 18+.
      </p>
      <p>
        SkySteaks will never ask you to send crypto or pay a fee.{" "}
        <Link href="/fairness" className="font-semibold text-[var(--text)] underline underline-offset-2">
          How rounds are decided
        </Link>
      </p>
    </footer>
  )
}
