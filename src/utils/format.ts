// Formatação de textos exibidos na tela (sempre no fuso de Brasília).
import { TIME_ZONE } from './time'

// "em 7 min", "agora", "em 1h05".
export function formatRelative(minutes: number): string {
  if (minutes <= 0) return 'agora'
  if (minutes < 60) return `em ${minutes} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return `em ${h}h${String(m).padStart(2, '0')}`
}

// Horário atual "HH:MM" em Brasília.
export function formatClock(date: Date): string {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

// Data "dd/mm/aaaa" em Brasília (usada no aviso de snapshot).
export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: TIME_ZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date)
}

// Chave "aaaa-mm-dd" do dia em Brasília, para comparar dias.
function dayKey(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(date)
}

/**
 * Rótulo do dia de uma partida futura: "" se for hoje, "amanhã" ou o dia
 * da semana ("segunda") quando for mais longe.
 */
export function formatDayLabel(now: Date, minutesFromNow: number): string {
  const target = new Date(now.getTime() + minutesFromNow * 60_000)
  if (dayKey(target) === dayKey(now)) return ''
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60_000)
  if (dayKey(target) === dayKey(tomorrow)) return 'amanhã'
  return new Intl.DateTimeFormat('pt-BR', { timeZone: TIME_ZONE, weekday: 'long' })
    .format(target)
    .replace('-feira', '')
}
