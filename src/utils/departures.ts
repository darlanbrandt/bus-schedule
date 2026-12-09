// Lógica pura de "qual o próximo ônibus": janela de tempo, filtros por
// linha, virada da meia-noite e ordenação por prioridade.
import type { BusLine, Departure } from '@/types/schedule'
import { isZenaideLine } from '@/lib/lines'
import { getDayType, getLocalClock, minutesToClock, timeToMinutes } from './time'

export const WINDOW_MINUTES = 30
const ZENAIDE_K_CUTOFF = 20 * 60

export interface UpcomingDeparture {
  lineCode: string
  lineName: string
  priority: boolean
  // Horário de relógio "HH:MM" (já convertido de "24:xx" para "00:xx").
  time: string
  markers: string[]
  // Minutos a partir de agora (0 = saindo agora).
  minutesFromNow: number
}

export interface DepartureBoard {
  // 1 ou 2 partidas em destaque (mesmo horário).
  highlight: UpcomingDeparture[]
  // Restante da janela.
  others: UpcomingDeparture[]
  // Quando a janela está vazia: próxima partida de qualquer linha.
  nextAvailable: UpcomingDeparture | null
}

/**
 * Regra da Zenaide via Ceniro: horários com K ou KR antes das 20:00 passam
 * pelo Kobrasol e são descartados. A partir das 20:00 valem normalmente.
 */
export function isDepartureAllowed(line: BusLine, departure: Departure): boolean {
  if (!isZenaideLine(line.name)) return true
  const hasK = departure.markers.some((m) => m === 'K' || m === 'KR')
  return !(hasK && timeToMinutes(departure.time) < ZENAIDE_K_CUTOFF)
}

/**
 * Coleta as partidas permitidas dos dias de serviço indicados (offset em dias
 * a partir de hoje), com a distância em minutos até agora.
 *
 * O offset -1 cobre os horários "24:xx" listados no fim da coluna do dia
 * anterior (padrão da empresa para a madrugada); o offset +1 cobre a coluna
 * do dia seguinte quando a janela passa da meia-noite.
 */
function collectDepartures(lines: BusLine[], now: Date, offsets: number[]): UpcomingDeparture[] {
  const clock = getLocalClock(now)
  const result: UpcomingDeparture[] = []
  for (const offset of offsets) {
    const dayType = getDayType(clock.dayOfWeek + offset)
    for (const line of lines) {
      for (const departure of line.departures[dayType]) {
        if (!isDepartureAllowed(line, departure)) continue
        // Posição da partida em relação à meia-noite de hoje.
        const absolute = timeToMinutes(departure.time) + offset * 1440
        result.push({
          lineCode: line.code,
          lineName: line.name,
          priority: line.priority,
          time: minutesToClock(absolute),
          markers: departure.markers,
          minutesFromNow: absolute - clock.minutes,
        })
      }
    }
  }
  return result
}

// Lista as partidas entre agora e agora + windowMinutes (inclusivo nas duas pontas).
export function getDeparturesInWindow(
  lines: BusLine[],
  now: Date,
  windowMinutes: number = WINDOW_MINUTES,
): UpcomingDeparture[] {
  return sortDepartures(
    collectDepartures(lines, now, [-1, 0, 1]).filter(
      (d) => d.minutesFromNow >= 0 && d.minutesFromNow <= windowMinutes,
    ),
  )
}

/**
 * Ordena por horário; no empate, prioritárias primeiro; depois pelo código
 * da linha para manter a ordem estável.
 */
export function sortDepartures(list: UpcomingDeparture[]): UpcomingDeparture[] {
  return [...list].sort(
    (a, b) =>
      a.minutesFromNow - b.minutesFromNow ||
      Number(b.priority) - Number(a.priority) ||
      a.lineCode.localeCompare(b.lineCode),
  )
}

// Próxima partida de qualquer linha nos próximos 8 dias (usada no estado vazio).
export function findNextDeparture(lines: BusLine[], now: Date): UpcomingDeparture | null {
  const offsets = [-1, 0, 1, 2, 3, 4, 5, 6, 7, 8]
  const future = collectDepartures(lines, now, offsets).filter((d) => d.minutesFromNow >= 0)
  return sortDepartures(future)[0] ?? null
}

/**
 * Monta o quadro da tela: o primeiro horário vira destaque (até 2 cards
 * do mesmo horário); todo o resto vai para "Outras opções".
 */
export function buildDepartureBoard(lines: BusLine[], now: Date): DepartureBoard {
  const upcoming = getDeparturesInWindow(lines, now)
  if (upcoming.length === 0) {
    return { highlight: [], others: [], nextAvailable: findNextDeparture(lines, now) }
  }
  const firstTime = upcoming[0].minutesFromNow
  const sameTime = upcoming.filter((d) => d.minutesFromNow === firstTime)
  const highlight = sameTime.slice(0, 2)
  const others = upcoming.filter((d) => !highlight.includes(d))
  return { highlight, others, nextAvailable: null }
}
