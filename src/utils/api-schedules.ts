// Monta a resposta de GET /api/schedules a partir dos dados já lidos
// (mesmo parser, cache e fallback da página). Lógica pura, sem I/O.
import type { BusLine, DayType, ScheduleData } from '@/types/schedule'
import { isDepartureAllowed } from './departures'
import { minutesToClock, timeToMinutes } from './time'

export interface ApiLine {
  code: string
  name: string
  priority: boolean
  departures: Record<DayType, string[]>
}

export interface ApiSchedules {
  updatedAt: string
  source: 'live' | 'fallback'
  lines: ApiLine[]
}

const DAY_TYPES: DayType[] = ['weekday', 'saturday', 'sunday']

/**
 * Para onde vão os horários "24:xx" de cada coluna (dia de calendário real).
 * A Insular lista a madrugada no fim da coluna do dia anterior:
 *  - dias úteis (noites de seg a sex) -> madrugadas de ter a sáb;
 *  - sábado (noite de sáb) -> madrugada de domingo;
 *  - domingo (noite de dom) -> madrugada de segunda.
 */
const AFTER_MIDNIGHT_TARGETS: Record<DayType, DayType[]> = {
  weekday: ['weekday', 'saturday'],
  saturday: ['sunday'],
  sunday: ['weekday'],
}

// Limpa o nome para a API: sem código no fim ("(131)") e sem espaços extras.
export function apiLineName(name: string): string {
  return name
    .replace(/\s*\(\d+\)\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim()
}

// Converte um ISO 8601 qualquer para o horário de Brasília com "-03:00".
// (O Brasil não tem horário de verão desde 2019, então o offset é fixo.)
export function toBrasiliaIso(iso: string): string {
  const shifted = new Date(new Date(iso).getTime() - 3 * 60 * 60 * 1000)
  return `${shifted.toISOString().slice(0, 19)}-03:00`
}

/**
 * Converte uma linha: aplica o filtro da Zenaide, move a madrugada para o
 * tipo de dia em que o ônibus realmente sai, remove duplicatas e ordena.
 */
export function toApiLine(line: BusLine): ApiLine {
  const buckets: Record<DayType, Set<number>> = {
    weekday: new Set(),
    saturday: new Set(),
    sunday: new Set(),
  }
  for (const column of DAY_TYPES) {
    for (const departure of line.departures[column]) {
      if (!isDepartureAllowed(line, departure)) continue
      const minutes = timeToMinutes(departure.time)
      if (minutes >= 1440) {
        for (const target of AFTER_MIDNIGHT_TARGETS[column]) buckets[target].add(minutes - 1440)
      } else {
        buckets[column].add(minutes)
      }
    }
  }
  const toList = (set: Set<number>) => [...set].sort((a, b) => a - b).map(minutesToClock)
  return {
    code: line.code,
    name: apiLineName(line.name),
    priority: line.priority,
    departures: {
      weekday: toList(buckets.weekday),
      saturday: toList(buckets.saturday),
      sunday: toList(buckets.sunday),
    },
  }
}

// Monta a resposta completa da rota.
export function buildApiSchedules(data: ScheduleData): ApiSchedules {
  return {
    updatedAt: toBrasiliaIso(data.fetchedAt),
    source: data.source === 'live' ? 'live' : 'fallback',
    lines: data.lines.map(toApiLine),
  }
}
