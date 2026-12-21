// Testes de GET /api/schedules: headers, formato, filtro K/KR, madrugada e ordenação.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ScheduleData } from '@/types/schedule'
import { loadAllFixtures } from './helpers'

// A rota usa getSchedules (cache + fallback); aqui ele devolve as fixtures.
let scheduleSource: () => Promise<ScheduleData> = async () => liveData()
vi.mock('@/lib/fetch-schedules', () => ({ getSchedules: () => scheduleSource() }))

const { GET } = await import('@/app/api/schedules/route')

const liveData = (): ScheduleData => ({
  source: 'live',
  fetchedAt: '2026-12-21T03:07:00.000Z',
  lines: loadAllFixtures(),
})

// Chama a rota e devolve resposta + JSON.
async function callRoute() {
  const response = await GET()
  const text = await response.text()
  return { response, text, body: JSON.parse(text) }
}

describe('GET /api/schedules', () => {
  beforeEach(() => {
    scheduleSource = async () => liveData()
  })

  it('responde 200 com os headers exigidos pelo widget', async () => {
    const { response, text } = await callRoute()
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('application/json; charset=utf-8')
    expect(response.headers.get('access-control-allow-origin')).toBe('*')
    expect(response.headers.get('cache-control')).toBe('s-maxage=43200, stale-while-revalidate=86400')
    expect(new TextEncoder().encode(text).length).toBeLessThan(100 * 1024)
  })

  it('segue o formato: updatedAt em -03:00, source e linhas', async () => {
    const { body } = await callRoute()
    expect(Object.keys(body)).toEqual(['updatedAt', 'source', 'lines'])
    expect(body.updatedAt).toBe('2026-12-21T00:07:00-03:00')
    expect(body.source).toBe('live')
    expect(body.lines.map((l: { code: string }) => l.code)).toEqual([
      '0392', '7631', '0763', '7632', '0131', '0039',
    ])
    for (const line of body.lines) {
      expect(Object.keys(line)).toEqual(['code', 'name', 'priority', 'departures'])
      expect(Object.keys(line.departures)).toEqual(['weekday', 'saturday', 'sunday'])
      for (const list of Object.values(line.departures) as string[][]) {
        expect(Array.isArray(list)).toBe(true)
      }
    }
  })

  it('nomes limpos e prioridade por nome', async () => {
    const { body } = await callRoute()
    const summary = body.lines.map((l: { name: string; priority: boolean }) => [l.name, l.priority])
    expect(summary).toEqual([
      ['Forquilhinha/Rodeio via Palmares', true],
      ['P. R. Lisboa (Florianópolis)', false],
      ['Los Angeles via Palmares', true],
      ['Zenaide via Ceniro Martins', false],
      ['Ceniro Martins (via Jardim das Palmeiras)', false],
      ['Forquilhas via Los Angeles', true],
    ])
  })

  it('Zenaide: remove K/KR antes das 20:00 e mantém a partir das 20:00', async () => {
    const { body } = await callRoute()
    const zenaide = body.lines.find((l: { code: string }) => l.code === '7632').departures
    // K/KR antes das 20h (fora)
    expect(zenaide.weekday).not.toContain('11:30') // K
    expect(zenaide.weekday).not.toContain('17:50') // KR
    expect(zenaide.weekday).not.toContain('18:30') // K
    expect(zenaide.saturday).not.toContain('17:00') // K
    // SM / SMR continuam; K/KR depois das 20h ficam
    expect(zenaide.weekday).toContain('19:10') // SMR
    expect(zenaide.weekday).toContain('22:35') // KR
    expect(zenaide.saturday).toEqual(expect.arrayContaining(['21:00', '22:50'])) // K
    // domingo é todo K: só sobram os das 20h em diante
    expect(zenaide.sunday).toEqual(['20:20', '20:40', '22:30'])
  })

  it('madrugada: 24:xx da coluna de dias úteis vira 00:xx em weekday e saturday', async () => {
    const { body } = await callRoute()
    const forquilhas = body.lines.find((l: { code: string }) => l.code === '0039').departures
    expect(forquilhas.weekday.slice(0, 3)).toEqual(['00:00', '00:30', '05:40'])
    expect(forquilhas.saturday.slice(0, 3)).toEqual(['00:00', '00:30', '09:00'])
    expect(forquilhas.sunday[0]).toBe('07:15')
    expect(JSON.stringify(body)).not.toMatch(/"2[4-9]:/)
  })

  it('horários em HH:MM, ordenados e sem duplicatas', async () => {
    const { body } = await callRoute()
    for (const line of body.lines) {
      for (const list of Object.values(line.departures) as string[][]) {
        for (const time of list) expect(time).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/)
        expect([...list].sort()).toEqual(list)
        expect(new Set(list).size).toBe(list.length)
      }
    }
  })

  it('no fallback responde 200 com source "fallback"', async () => {
    scheduleSource = async () => ({ ...liveData(), source: 'snapshot' })
    const { response, body } = await callRoute()
    expect(response.status).toBe(200)
    expect(body.source).toBe('fallback')
  })

  it('só responde 500 se não houver nem snapshot', async () => {
    scheduleSource = async () => {
      throw new Error('sem dados')
    }
    // Silencia o log de erro esperado da rota.
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const response = await GET()
    consoleError.mockRestore()
    expect(response.status).toBe(500)
    expect(response.headers.get('content-type')).toBe('application/json; charset=utf-8')
    expect(response.headers.get('access-control-allow-origin')).toBe('*')
  })
})
