// Funções auxiliares dos testes: carregar fixtures e montar linhas sintéticas.
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { decodeSchedulePage, parseSchedulePage } from '@/lib/parse-schedule'
import type { BusLine, DayType, Departure } from '@/types/schedule'

// Lê e faz o parse de uma página salva em fixtures/.
export function loadFixture(code: string): BusLine[] {
  const bytes = readFileSync(path.join(__dirname, '..', 'fixtures', `${code}.htm`))
  return parseSchedulePage(decodeSchedulePage(bytes), code)
}

// Lê todas as linhas das 5 páginas.
export function loadAllFixtures(): BusLine[] {
  return ['0392', '7631', '0763', '7632', '0039'].flatMap(loadFixture)
}

// "19:50 K" -> { time: "19:50", markers: ["K"] }
function dep(spec: string): Departure {
  const [time, ...markers] = spec.split(' ')
  return { time, markers }
}

// Cria uma linha sintética com horários por tipo de dia.
export function makeLine(
  code: string,
  name: string,
  priority: boolean,
  departures: Partial<Record<DayType, string[]>>,
): BusLine {
  return {
    code,
    name,
    priority,
    departures: {
      weekday: (departures.weekday ?? []).map(dep),
      saturday: (departures.saturday ?? []).map(dep),
      sunday: (departures.sunday ?? []).map(dep),
    },
  }
}

// Cria um Date a partir de data/hora de Brasília (UTC-3, sem horário de verão).
export function brt(isoLocal: string): Date {
  return new Date(`${isoLocal}:00-03:00`)
}
