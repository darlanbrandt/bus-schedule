// Configuração das linhas consultadas e regra de prioridade.

export const SCHEDULE_BASE_URL =
  'https://www.insulartc.com.br/estrela/ws1/linhas/horarios/intermunicipal'

// Códigos das páginas lidas (cada página pode gerar mais de uma linha,
// ex.: a 7632 também traz horários da Linha 131).
export const LINE_CODES = ['0392', '7631', '0763', '7632', '0039'] as const

// Monta a URL da página de horários de um código.
export function scheduleUrl(code: string): string {
  return `${SCHEDULE_BASE_URL}/${code}.htm`
}

// Trechos de nome (sem acento, minúsculos) das linhas prioritárias:
// menos cheias, então vencem em caso de empate de horário.
const PRIORITY_NAME_PARTS = ['forquilhinha', 'los angeles', 'forquilhas']

// Remove acentos e padroniza caixa para comparar nomes.
export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
}

// Diz se uma linha é prioritária a partir do nome extraído da página.
export function isPriorityLine(name: string): boolean {
  const normalized = normalizeText(name)
  return PRIORITY_NAME_PARTS.some((part) => normalized.includes(part))
}

// Diz se a linha é a Zenaide via Ceniro (regra especial do K/KR).
export function isZenaideLine(name: string): boolean {
  return normalizeText(name).includes('zenaide')
}
