// Testes do parser usando os HTMLs reais salvos em fixtures/.
import { describe, expect, it } from 'vitest'
import { loadFixture } from './helpers'

const times = (list: { time: string }[]) => list.map((d) => d.time)

describe('parseSchedulePage', () => {
  it('extrai nome (sem código) e prioridade de cada linha', () => {
    const summary = ['0392', '7631', '0763', '7632', '0039']
      .flatMap(loadFixture)
      .map((l) => [l.code, l.name, l.priority])
    expect(summary).toEqual([
      ['0392', 'Forquilhinha/Rodeio via Palmares', true],
      ['7631', 'P. R. Lisboa (Florianópolis)', false],
      ['0763', 'Los Angeles via Palmares', true],
      ['7632', 'Zenaide via Ceniro Martins', false],
      ['0131', 'Ceniro Martins (via Jardim das Palmeiras) (131)', false],
      ['0039', 'Forquilhas via Los Angeles', true],
    ])
  })

  it('pega só a seção Volta e ignora a Ida', () => {
    const [line] = loadFixture('0392')
    expect(times(line.departures.weekday)).toEqual([
      '08:40', '10:50', '11:50', '12:25', '14:25', '15:10', '15:55',
      '16:35', '17:25', '17:55', '18:35', '19:10', '19:30', '22:25',
    ])
    // 06:00 só existe na Ida
    expect(times(line.departures.weekday)).not.toContain('06:00')
    expect(times(line.departures.saturday)).toEqual(['10:30', '11:50', '13:10'])
    expect(line.departures.sunday).toEqual([])
  })

  it('separa as 3 colunas pelo colspan do cabeçalho (3 úteis, 2 sábado, 1 domingo)', () => {
    const [line] = loadFixture('7631')
    expect(line.departures.weekday).toHaveLength(46)
    expect(times(line.departures.saturday)).toContain('16:05')
    expect(times(line.departures.saturday).at(-1)).toBe('20:10')
    expect(times(line.departures.sunday)).toEqual([
      '06:30', '07:50', '09:50', '11:10', '12:30', '13:50',
      '14:40', '15:50', '17:10', '18:30', '19:10',
    ])
  })

  it('lê os marcadores colados ao horário', () => {
    const [zenaide] = loadFixture('7632')
    const find = (t: string) => zenaide.departures.weekday.find((d) => d.time === t)
    expect(find('22:35')?.markers).toEqual(['KR'])
    expect(find('11:30')?.markers).toEqual(['K'])
    expect(find('19:10')?.markers).toEqual(['SMR'])
    expect(zenaide.departures.sunday.every((d) => d.markers[0] === 'K')).toBe(true)

    const [forquilhas] = loadFixture('0039')
    expect(forquilhas.departures.weekday.find((d) => d.time === '15:55')?.markers).toEqual([
      'C',
      'EXTRA',
    ])
  })

  it('separa os horários (131) da página 7632 em uma linha própria', () => {
    const [zenaide, line131] = loadFixture('7632')
    expect(times(line131.departures.weekday)).toEqual(['16:30', '16:55', '19:30'])
    expect(times(zenaide.departures.weekday)).not.toContain('16:30')
  })

  it('mantém horários da madrugada como 24:xx no dia anterior', () => {
    const [line] = loadFixture('0039')
    expect(times(line.departures.weekday).slice(-2)).toEqual(['24:00', '24:30'])
  })
})
