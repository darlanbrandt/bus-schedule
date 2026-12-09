// Parser das páginas de horário da Insular/Estrela.
//
// As páginas são planilhas do Excel exportadas para HTML (windows-1252).
// Estrutura relevante:
//   - 1ª linha com texto: nome da linha (ex.: "039.2 - Forquilhinha/Rodeio via Palmares")
//   - linha-título "Partidas do Bairro (Ida)" ou "Partidas do TICEN / Fpolis. (Volta)"
//   - linha de cabeçalho com colspan: Dias Úteis (3 colunas), Sábados (2), Domingos e Feriados (1)
//   - linhas de horários "HH.MM" com marcadores colados (ex.: "19.10SMR", "15.55C-Extra")
//   - horários "(131)" pertencem a outra linha, descrita no rodapé da seção
import type { BusLine, DayType, Departure } from '@/types/schedule'
import { isPriorityLine } from './lines'

interface Cell {
  text: string
  colspan: number
}

// Decodifica os bytes da página (windows-1252) para string.
export function decodeSchedulePage(bytes: ArrayBuffer | Uint8Array): string {
  return new TextDecoder('windows-1252').decode(bytes)
}

// Converte entidades HTML comuns e normaliza espaços.
function cleanText(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, ' ')
    .trim()
}

// Extrai as linhas da tabela como listas de células (texto + colspan).
function extractRows(html: string): Cell[][] {
  const rows: Cell[][] = []
  const rowRegex = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi
  const cellRegex = /<td\b([^>]*)>([\s\S]*?)<\/td>/gi
  for (const rowMatch of html.matchAll(rowRegex)) {
    const cells: Cell[] = []
    for (const cellMatch of rowMatch[1].matchAll(cellRegex)) {
      const colspanMatch = cellMatch[1].match(/colspan\s*=\s*"?(\d+)/i)
      cells.push({
        text: cleanText(cellMatch[2]),
        colspan: colspanMatch ? Number(colspanMatch[1]) : 1,
      })
    }
    rows.push(cells)
  }
  return rows
}

// Identifica o tipo de dia pelo texto do cabeçalho da coluna.
function dayTypeFromHeader(text: string): DayType | null {
  const t = text.toLowerCase()
  if (t.includes('teis')) return 'weekday' // "Dias Úteis"
  if (t.includes('bado')) return 'saturday' // "Sábados"
  if (t.includes('domingo')) return 'sunday'
  return null
}

// Limpa o nome da linha: tira o código do início ("039.2 - ") e do fim ("(763.2/4)").
export function cleanLineName(raw: string): string {
  return raw
    .replace(/^[\d.]+\s*-\s*/, '')
    .replace(/\s*\([\d./]+\)\s*$/, '')
    .trim()
}

// Separa o sufixo de um horário em marcadores: "SMR" -> ["SMR"], "C-Extra" -> ["C", "EXTRA"].
function parseMarkers(suffix: string): string[] {
  return suffix
    .replace(/\(\d+\)/g, '')
    .split(/[\s-]+/)
    .map((m) => m.trim().toUpperCase())
    .filter(Boolean)
}

// Lê uma célula de horário; devolve null se não for horário.
function parseDepartureCell(text: string): { departure: Departure; subLine: string | null } | null {
  const match = text.match(/^(\d{1,2})[.:](\d{2})\s*(.*)$/)
  if (!match) return null
  const [, hh, mm, suffix] = match
  const subLineMatch = suffix.match(/\((\d+)\)/)
  return {
    departure: { time: `${hh.padStart(2, '0')}:${mm}`, markers: parseMarkers(suffix) },
    subLine: subLineMatch ? subLineMatch[1] : null,
  }
}

// Ordena horários "HH:MM" (funciona também para "24:xx").
function byTime(a: Departure, b: Departure): number {
  return a.time.localeCompare(b.time)
}

// Cria um registro vazio de horários por tipo de dia.
function emptyDepartures(): Record<DayType, Departure[]> {
  return { weekday: [], saturday: [], sunday: [] }
}

/**
 * Faz o parse de uma página e devolve as linhas encontradas na seção Volta
 * (partidas do TICEN). Normalmente é uma linha só; a página 7632 também
 * devolve a Linha 131.
 */
export function parseSchedulePage(html: string, code: string): BusLine[] {
  const rows = extractRows(html)
  const nonEmpty = (row: Cell[]) => row.filter((c) => c.text !== '')

  // Nome: primeira célula com texto da página.
  const firstRow = rows.find((r) => nonEmpty(r).length > 0)
  const rawName = firstRow ? nonEmpty(firstRow)[0].text : code
  const name = cleanLineName(rawName)

  const main = emptyDepartures()
  const subLines = new Map<string, Record<DayType, Departure[]>>()
  const subLineNames = new Map<string, string>()

  let inVolta = false
  // Tipo de dia de cada coluna física, definido pelo cabeçalho da seção atual.
  let columnDayTypes: (DayType | null)[] = []

  for (const row of rows) {
    const filled = nonEmpty(row)
    if (filled.length === 0) continue
    const firstText = filled[0].text

    // Início de seção: decide se é Volta (interessa) ou Ida (ignora).
    if (/^Partidas do/i.test(firstText)) {
      inVolta = /TICEN/i.test(firstText)
      columnDayTypes = []
      continue
    }
    // Rodapé de fim dos horários.
    if (/^Observa/i.test(firstText) || /^ITINER/i.test(firstText)) {
      inVolta = false
      continue
    }
    if (!inVolta) continue

    // Cabeçalho: expande colspans para mapear coluna -> tipo de dia.
    if (row.some((c) => dayTypeFromHeader(c.text))) {
      columnDayTypes = row.flatMap((c) => Array(c.colspan).fill(dayTypeFromHeader(c.text)))
      continue
    }

    // Rodapé de sub-linha: "Horárioss na Linha 131 - Ceniro Martins (...) até o Ponto Final..."
    const subLineFooter = firstText.match(/Linha\s+(\d+)\s*-\s*(.+?)(?:\s+(?:at[eé]|com)(?=\s|$).*)?$/i)
    if (subLineFooter && !parseDepartureCell(firstText)) {
      subLineNames.set(subLineFooter[1], subLineFooter[2].trim())
      continue
    }

    // Linha de horários: cada célula cai no tipo de dia da sua coluna.
    let column = 0
    for (const cell of row) {
      const dayType = columnDayTypes[column]
      column += cell.colspan
      if (!dayType) continue
      const parsed = parseDepartureCell(cell.text)
      if (!parsed) continue
      if (parsed.subLine) {
        if (!subLines.has(parsed.subLine)) subLines.set(parsed.subLine, emptyDepartures())
        subLines.get(parsed.subLine)![dayType].push(parsed.departure)
      } else {
        main[dayType].push(parsed.departure)
      }
    }
  }

  // Monta o resultado com horários ordenados.
  const sortAll = (d: Record<DayType, Departure[]>) => {
    for (const key of Object.keys(d) as DayType[]) d[key].sort(byTime)
    return d
  }
  const result: BusLine[] = [{ code, name, priority: isPriorityLine(name), departures: sortAll(main) }]
  for (const [subCode, departures] of subLines) {
    const subName = `${subLineNames.get(subCode) ?? `Linha ${subCode}`} (${subCode})`
    result.push({
      code: subCode.padStart(4, '0'),
      name: subName,
      priority: isPriorityLine(subName),
      departures: sortAll(departures),
    })
  }
  return result
}
