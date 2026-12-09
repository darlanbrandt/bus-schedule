// Estado vazio: nada sai nos próximos 30 min; mostra a próxima partida disponível.
import { MoonStar } from 'lucide-react'
import type { UpcomingDeparture } from '@/utils/departures'
import { formatDayLabel, formatRelative } from '@/utils/format'

interface EmptyStateProps {
  next: UpcomingDeparture | null
  now: Date
}

export function EmptyState({ next, now }: EmptyStateProps) {
  const dayLabel = next ? formatDayLabel(now, next.minutesFromNow) : ''
  return (
    <section className="rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-zinc-200/70 dark:bg-zinc-900 dark:ring-zinc-800">
      <MoonStar className="mx-auto size-8 text-amber-500" aria-hidden />
      <p className="mt-3 text-lg font-semibold text-balance">Nenhum ônibus nos próximos 30 min</p>
      {next ? (
        <div className="mt-5 rounded-xl bg-amber-50 p-4 dark:bg-amber-400/10">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Próximo disponível</p>
          <p className="mt-1 text-4xl font-semibold tabular-nums text-amber-600 dark:text-amber-400">
            {next.time}
          </p>
          <p className="mt-1 font-medium">{next.lineName}</p>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            {dayLabel ? `${dayLabel} · ` : ''}
            {formatRelative(next.minutesFromNow)}
          </p>
        </div>
      ) : (
        <p className="mt-2 text-zinc-500">Sem horários cadastrados.</p>
      )}
    </section>
  )
}
