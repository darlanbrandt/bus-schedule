// Card grande da próxima partida.
import { Bus, Star } from 'lucide-react'
import type { UpcomingDeparture } from '@/utils/departures'
import { formatRelative } from '@/utils/format'

interface HighlightCardProps {
  departure: UpcomingDeparture
  // Em dupla o card fica mais compacto para caberem lado a lado.
  compact?: boolean
}

export function HighlightCard({ departure, compact = false }: HighlightCardProps) {
  return (
    <article className="group rounded-2xl bg-amber-500 p-5 text-amber-950 shadow-lg shadow-amber-500/25 transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-xl dark:bg-amber-400 dark:shadow-amber-400/10">
      <div className="flex items-center justify-between text-sm font-medium opacity-80">
        <span className="flex items-center gap-1.5">
          <Bus className="size-4" aria-hidden />
          {departure.lineCode}
        </span>
        {departure.priority && (
          <span className="flex items-center gap-1" title="Prioritária: costuma ser mais vazia">
            <Star className="size-3.5 fill-current" aria-hidden />
            {!compact && 'prioritária'}
          </span>
        )}
      </div>
      <p
        className={`mt-3 font-semibold tracking-tight tabular-nums ${compact ? 'text-5xl' : 'text-7xl'}`}
      >
        {departure.time}
      </p>
      <p className={`mt-2 font-medium leading-snug ${compact ? 'text-base' : 'text-xl'}`}>
        {departure.lineName}
      </p>
      <p className="mt-3 inline-block rounded-full bg-amber-950/10 px-3 py-1 text-sm font-semibold">
        {formatRelative(departure.minutesFromNow)}
      </p>
    </article>
  )
}
