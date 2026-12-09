// Utilitários de data/hora sempre no fuso de Brasília, independente do
// fuso do servidor (o Vercel roda em UTC) ou do navegador.
import type { DayType } from '@/types/schedule'

export const TIME_ZONE = 'America/Sao_Paulo'

export interface LocalClock {
  // 0 = domingo ... 6 = sábado
  dayOfWeek: number
  // Minutos desde 00:00 do dia local.
  minutes: number
}

const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6,
}

const formatter = new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE,
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

// Lê dia da semana e horário em America/Sao_Paulo para um instante qualquer.
export function getLocalClock(date: Date): LocalClock {
  const parts = Object.fromEntries(formatter.formatToParts(date).map((p) => [p.type, p.value]))
  return {
    dayOfWeek: WEEKDAY_INDEX[parts.weekday],
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  }
}

/**
 * Tipo de dia (coluna da tabela) para um dia da semana.
 * Isolada de propósito: se um dia feriados passarem a contar como domingo,
 * a mudança fica só aqui.
 */
export function getDayType(dayOfWeek: number): DayType {
  const normalized = ((dayOfWeek % 7) + 7) % 7
  if (normalized === 0) return 'sunday'
  if (normalized === 6) return 'saturday'
  return 'weekday'
}

// Rótulo em português do tipo de dia.
export function dayTypeLabel(dayType: DayType): string {
  return { weekday: 'Dia útil', saturday: 'Sábado', sunday: 'Domingo' }[dayType]
}

// "HH:MM" -> minutos (aceita "24:30" = 1470, padrão da empresa para a madrugada).
export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

// Minutos -> "HH:MM" de relógio (1470 vira "00:30").
export function minutesToClock(minutes: number): string {
  const wrapped = ((minutes % 1440) + 1440) % 1440
  const h = Math.floor(wrapped / 60)
  const m = wrapped % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}
