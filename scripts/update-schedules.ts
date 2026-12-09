// Atualiza data/schedules.json com os horários atuais do site.
// Uso: npm run update-schedules (e commitar o arquivo gerado).
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { fetchAllLines } from '../src/lib/fetch-schedules'
import type { ScheduleData } from '../src/types/schedule'

// Baixa, valida e grava o snapshot.
async function main() {
  const lines = await fetchAllLines()
  const data: ScheduleData = { source: 'snapshot', fetchedAt: new Date().toISOString(), lines }
  const target = path.join(__dirname, '..', 'data', 'schedules.json')
  writeFileSync(target, JSON.stringify(data, null, 2) + '\n')
  for (const line of lines) {
    const d = line.departures
    console.log(`${line.code} ${line.name}: ${d.weekday.length}/${d.saturday.length}/${d.sunday.length}`)
  }
  console.log(`Snapshot salvo em ${target}`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
