// Lista compacta com as demais partidas da janela.
import type { UpcomingDeparture } from '@/utils/departures'
import { formatRelative } from '@/utils/format'

export function OtherDepartures({ departures }: { departures: UpcomingDeparture[] }) {
  if (departures.length === 0) return null
  return (
    <section className="mt-8">
      <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        Outras opções
      </h2>
      <ul className="space-y-2">
        {departures.map((d) => (
          <li
            key={`${d.lineCode}-${d.time}-${d.minutesFromNow}`}
            className="flex items-center gap-4 rounded-xl bg-white px-4 py-3 shadow-sm ring-1 ring-zinc-200/70 transition-colors hover:bg-amber-50 dark:bg-zinc-900 dark:ring-zinc-800 dark:hover:bg-zinc-800/70"
          >
            <span className="text-lg font-semibold tabular-nums">{d.time}</span>
            <span className="min-w-0 flex-1 leading-snug">{d.lineName}</span>
            <span className="shrink-0 text-sm text-zinc-500 dark:text-zinc-400">
              {formatRelative(d.minutesFromNow)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
