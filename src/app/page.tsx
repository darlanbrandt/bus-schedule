// Página única: busca os horários no servidor (cache de 12h) e entrega
// para o componente do cliente, que calcula as partidas com o relógio local.
import { BusBoard } from '@/components/bus-board'
import { getSchedules } from '@/lib/fetch-schedules'

// Regera a página no máximo a cada 12h (ISR).
export const revalidate = 43200

export default async function HomePage() {
  const data = await getSchedules()
  return <BusBoard data={data} />
}
