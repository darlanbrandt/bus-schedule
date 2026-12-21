// GET /api/schedules: tabela completa de horários (seção Volta) para o
// widget do iPhone, que calcula sozinho os próximos ônibus.
// Não filtra pelo horário atual de propósito.
import { getSchedules } from '@/lib/fetch-schedules'
import { buildApiSchedules } from '@/utils/api-schedules'

// Cache na CDN do Vercel: 12h, servindo cópia velha por até 24h enquanto revalida.
const CACHE_CONTROL = 's-maxage=43200, stale-while-revalidate=86400'

const BASE_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
}

// Monta uma resposta JSON com os headers exigidos pelo widget.
function json(body: unknown, status: number, cache: boolean): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...BASE_HEADERS,
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cache ? CACHE_CONTROL : 'no-store',
      // O Vercel consome o s-maxage do Cache-Control na CDN; este header
      // controla a CDN e deixa o Cache-Control chegar intacto ao cliente.
      ...(cache ? { 'Vercel-CDN-Cache-Control': CACHE_CONTROL } : {}),
    },
  })
}

export async function GET(): Promise<Response> {
  try {
    // getSchedules já cai no snapshot se a Insular falhar: sempre 200 com dados.
    const data = await getSchedules()
    return json(buildApiSchedules(data), 200, true)
  } catch (error) {
    // Só chega aqui se nem o snapshot puder ser usado.
    console.error('Falha ao montar /api/schedules:', error)
    return json({ error: 'Horários indisponíveis' }, 500, false)
  }
}

// Pré-voo de CORS (o widget não precisa, mas evita surpresa em clientes web).
export function OPTIONS(): Response {
  return new Response(null, { status: 204, headers: BASE_HEADERS })
}
