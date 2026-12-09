'use client'
// Tela principal: recalcula o quadro de partidas sozinha a cada 30s.
import { Clock, Info } from 'lucide-react'
import { useMemo } from 'react'
import { useNow } from '@/hooks/use-now'
import type { ScheduleData } from '@/types/schedule'
import { buildDepartureBoard } from '@/utils/departures'
import { formatClock, formatDate } from '@/utils/format'
import { dayTypeLabel, getDayType, getLocalClock } from '@/utils/time'
import { EmptyState } from './empty-state'
import { HighlightCard } from './highlight-card'
import { OtherDepartures } from './other-departures'

export function BusBoard({ data }: { data: ScheduleData }) {
  const now = useNow(30_000)

  // Quadro recalculado só quando o minuto muda.
  const board = useMemo(() => (now ? buildDepartureBoard(data.lines, now) : null), [data.lines, now])

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-10 pt-8">
      <header className="mb-6 flex items-end justify-between">
        <div>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Saindo do TICEN</p>
          <h1 className="text-2xl font-semibold tracking-tight">Próximo ônibus</h1>
        </div>
        {now && (
          <div className="text-right">
            <p className="flex items-center justify-end gap-1.5 text-lg font-semibold tabular-nums">
              <Clock className="size-4 text-amber-500" aria-hidden />
              {formatClock(now)}
            </p>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              {dayTypeLabel(getDayType(getLocalClock(now).dayOfWeek))}
            </p>
          </div>
        )}
      </header>

      {!now || !board ? (
        // Placeholder enquanto o relógio do navegador não está disponível.
        <div className="h-56 animate-pulse rounded-2xl bg-zinc-200 dark:bg-zinc-800" />
      ) : board.highlight.length === 0 ? (
        <EmptyState next={board.nextAvailable} now={now} />
      ) : (
        <>
          <div className={board.highlight.length > 1 ? 'grid grid-cols-2 gap-3' : ''}>
            {board.highlight.map((d) => (
              <HighlightCard key={d.lineCode} departure={d} compact={board.highlight.length > 1} />
            ))}
          </div>
          <OtherDepartures departures={board.others} />
        </>
      )}

      {data.source === 'snapshot' && data.fetchedAt && (
        <p className="mt-auto flex items-center gap-1.5 pt-10 text-xs text-zinc-400 dark:text-zinc-500">
          <Info className="size-3.5" aria-hidden />
          Horários salvos em {formatDate(new Date(data.fetchedAt))} (site da empresa indisponível)
        </p>
      )}
    </main>
  )
}
