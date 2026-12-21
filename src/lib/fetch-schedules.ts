// Busca dos horários no servidor, com cache longo e fallback para o
// snapshot commitado em data/schedules.json.
import { unstable_cache } from 'next/cache'
import type { BusLine, ScheduleData } from '@/types/schedule'
import snapshot from '../../data/schedules.json'
import { LINE_CODES, scheduleUrl } from './lines'
import { decodeSchedulePage, parseSchedulePage } from './parse-schedule'

// Horário de ônibus muda raramente: revalida a cada 12h para bater o
// mínimo possível no site da empresa (o robots.txt bloqueia robôs).
export const REVALIDATE_SECONDS = 60 * 60 * 12

// Tag do cache das páginas, usada pelo botão "Atualizar horários".
export const SCHEDULES_CACHE_TAG = 'schedules'

// Baixa e faz o parse de uma página. Lança erro se o resultado parecer inválido.
async function fetchLine(code: string, init?: RequestInit): Promise<BusLine[]> {
  const response = await fetch(scheduleUrl(code), init)
  if (!response.ok) throw new Error(`HTTP ${response.status} em ${code}`)
  const html = decodeSchedulePage(await response.arrayBuffer())
  const lines = parseSchedulePage(html, code)
  const total = lines.reduce(
    (sum, l) => sum + l.departures.weekday.length + l.departures.saturday.length + l.departures.sunday.length,
    0,
  )
  // Página sem nenhum horário na Volta = layout mudou ou erro do site.
  if (total === 0) throw new Error(`Nenhum horário encontrado em ${code}`)
  return lines
}

// Baixa todas as linhas (usado pelo site e pelo script de atualização).
export async function fetchAllLines(init?: RequestInit): Promise<BusLine[]> {
  const results = await Promise.all(LINE_CODES.map((code) => fetchLine(code, init)))
  return results.flat()
}

// Devolve o snapshot commitado (sempre disponível).
export function getSnapshot(): ScheduleData {
  return { ...(snapshot as ScheduleData), source: 'snapshot' }
}

/**
 * Leitura ao vivo com cache de 12h (compartilhado pela página e pela API).
 * A hora da leitura fica guardada junto com os horários, para que
 * "fetchedAt" diga quando a Insular foi lida de fato, e não quando a
 * resposta foi montada. Erros não entram no cache.
 */
const getLiveSchedules = unstable_cache(
  async () => {
    const lines = await fetchAllLines({ cache: 'no-store' })
    return { lines, fetchedAt: new Date().toISOString() }
  },
  ['live-schedules-v1'],
  { revalidate: REVALIDATE_SECONDS, tags: [SCHEDULES_CACHE_TAG] },
)

/**
 * Dados para a página e para a API: tenta o site (com cache) e, se qualquer
 * página falhar, usa o snapshot inteiro para não misturar versões.
 */
export async function getSchedules(): Promise<ScheduleData> {
  try {
    const { lines, fetchedAt } = await getLiveSchedules()
    return { source: 'live', fetchedAt, lines }
  } catch (error) {
    console.error('Falha ao buscar horários, usando snapshot:', error)
    return getSnapshot()
  }
}
