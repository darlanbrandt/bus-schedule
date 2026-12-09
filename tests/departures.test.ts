// Testes da lógica de horário: filtros, janela, meia-noite, prioridade e fuso.
import { describe, expect, it } from 'vitest'
import {
  buildDepartureBoard,
  findNextDeparture,
  getDeparturesInWindow,
  isDepartureAllowed,
} from '@/utils/departures'
import { getDayType, getLocalClock } from '@/utils/time'
import { brt, loadAllFixtures, makeLine } from './helpers'

// Datas de referência (dez/2026): qua 09, sex 11, sáb 12, dom 13.
const summary = (list: { time: string; lineCode: string; markers: string[] }[]) =>
  list.map((d) => `${d.time} ${d.lineCode}${d.markers.length ? ' ' + d.markers.join(',') : ''}`)

describe('regra da Zenaide via Ceniro', () => {
  const zenaide = makeLine('7632', 'Zenaide via Ceniro Martins', false, {})
  const allowed = (spec: string) => {
    const [time, ...markers] = spec.split(' ')
    return isDepartureAllowed(zenaide, { time, markers })
  }

  it('descarta K/KR antes das 20:00 e aceita a partir das 20:00', () => {
    expect(allowed('19:50 K')).toBe(false)
    expect(allowed('19:50 KR')).toBe(false)
    expect(allowed('20:00 K')).toBe(true)
    expect(allowed('20:30 KR')).toBe(true)
    expect(allowed('19:30')).toBe(true)
    expect(allowed('19:10 SMR')).toBe(true)
  })

  it('não afeta outras linhas', () => {
    const other = makeLine('0039', 'Forquilhas via Los Angeles', true, {})
    expect(isDepartureAllowed(other, { time: '19:50', markers: ['K'] })).toBe(true)
  })
})

describe('janela de 30 minutos', () => {
  it('é inclusiva nas duas pontas', () => {
    const line = makeLine('0001', 'Teste', false, {
      weekday: ['17:59', '18:00', '18:30', '18:31'],
    })
    const result = getDeparturesInWindow([line], brt('2026-12-09T18:00'))
    expect(summary(result)).toEqual(['18:00 0001', '18:30 0001'])
    expect(result.map((d) => d.minutesFromNow)).toEqual([0, 30])
  })
})

describe('virada da meia-noite', () => {
  // Mesmos horários em todas as colunas; o marcador diz de que coluna veio.
  const line = makeLine('0001', 'Teste', false, {
    weekday: ['00:05 W', '23:55 W', '24:10 W'],
    saturday: ['00:05 S', '23:55 S', '24:10 S'],
    sunday: ['00:05 D', '23:55 D', '24:10 D'],
  })

  it('sexta 23:50: pega 24:xx da sexta e 00:xx do sábado', () => {
    expect(summary(getDeparturesInWindow([line], brt('2026-12-11T23:50')))).toEqual([
      '23:55 0001 W',
      '00:05 0001 S',
      '00:10 0001 W',
    ])
  })

  it('sábado 23:50: pega 24:xx do sábado e 00:xx do domingo', () => {
    expect(summary(getDeparturesInWindow([line], brt('2026-12-12T23:50')))).toEqual([
      '23:55 0001 S',
      '00:05 0001 D',
      '00:10 0001 S',
    ])
  })

  it('domingo 23:50: pega 24:xx do domingo e 00:xx da segunda', () => {
    expect(summary(getDeparturesInWindow([line], brt('2026-12-13T23:50')))).toEqual([
      '23:55 0001 D',
      '00:05 0001 W',
      '00:10 0001 D',
    ])
  })

  it('sábado 00:05: ainda enxerga os 24:xx da sexta', () => {
    expect(summary(getDeparturesInWindow([line], brt('2026-12-12T00:05')))).toEqual([
      '00:05 0001 S',
      '00:10 0001 W',
    ])
  })

  it('funciona com os dados reais (0039 tem 24:00 e 24:30 nos dias úteis)', () => {
    const result = getDeparturesInWindow(loadAllFixtures(), brt('2026-12-12T00:10'))
    expect(summary(result)).toEqual(['00:30 0039 LL'])
  })
})

describe('ordenação e destaque', () => {
  const lisboa = makeLine('7631', 'P. R. Lisboa', false, { weekday: ['18:40', '19:00'] })
  const zenaide = makeLine('7632', 'Zenaide via Ceniro Martins', false, { weekday: ['18:40 SM'] })
  const forquilhinha = makeLine('0392', 'Forquilhinha/Rodeio', true, { weekday: ['18:40', '18:50'] })

  it('no empate, a prioritária vem antes e as demais seguem pelo código', () => {
    const result = getDeparturesInWindow([lisboa, zenaide, forquilhinha], brt('2026-12-09T18:30'))
    expect(summary(result)).toEqual([
      '18:40 0392',
      '18:40 7631',
      '18:40 7632 SM',
      '18:50 0392',
      '19:00 7631',
    ])
  })

  it('três no mesmo horário viram 2 cards grandes + 1 em outras opções', () => {
    const board = buildDepartureBoard([lisboa, zenaide, forquilhinha], brt('2026-12-09T18:30'))
    expect(summary(board.highlight)).toEqual(['18:40 0392', '18:40 7631'])
    expect(summary(board.others)).toEqual(['18:40 7632 SM', '18:50 0392', '19:00 7631'])
    expect(board.nextAvailable).toBeNull()
  })

  it('um único primeiro horário vira um card grande só', () => {
    const board = buildDepartureBoard([lisboa, forquilhinha], brt('2026-12-09T18:45'))
    expect(summary(board.highlight)).toEqual(['18:50 0392'])
    expect(summary(board.others)).toEqual(['19:00 7631'])
  })
})

describe('estado vazio', () => {
  it('domingo 23:50 sem nada na janela: mostra a primeira partida de segunda', () => {
    const board = buildDepartureBoard(loadAllFixtures(), brt('2026-12-13T23:50'))
    expect(board.highlight).toEqual([])
    expect(board.others).toEqual([])
    expect(board.nextAvailable?.time).toBe('05:40')
    expect(board.nextAvailable?.lineCode).toBe('0039')
    expect(board.nextAvailable?.minutesFromNow).toBe(350)
  })

  it('procura vários dias à frente quando preciso', () => {
    const line = makeLine('0763', 'Los Angeles', true, { weekday: ['12:20'] })
    // sábado 13:00 -> próxima é segunda 12:20
    const next = findNextDeparture([line], brt('2026-12-12T13:00'))
    expect(next?.minutesFromNow).toBe(2 * 1440 - 40)
  })
})

describe('fuso horário', () => {
  it('o processo de teste roda em UTC (como o Vercel)', () => {
    expect(new Date('2026-12-12T02:30:00Z').getTimezoneOffset()).toBe(0)
  })

  it('usa America/Sao_Paulo para o dia e a hora', () => {
    // 02:30 UTC de sábado = 23:30 de sexta em Brasília
    const clock = getLocalClock(new Date('2026-12-12T02:30:00Z'))
    expect(clock).toEqual({ dayOfWeek: 5, minutes: 23 * 60 + 30 })
    expect(getDayType(clock.dayOfWeek)).toBe('weekday')
  })

  it('domingo 19:00 em Brasília: Zenaide K fica de fora, Lisboa 19:10 é o destaque', () => {
    const board = buildDepartureBoard(loadAllFixtures(), brt('2026-12-13T19:00'))
    expect(summary(board.highlight)).toEqual(['19:10 7631'])
    expect(board.others).toEqual([])
  })
})
