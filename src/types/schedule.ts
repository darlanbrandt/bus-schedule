// Tipos compartilhados entre o parser, a lógica de horário e a UI.

export type DayType = 'weekday' | 'saturday' | 'sunday'

export interface Departure {
  // "HH:MM". Horários depois da meia-noite seguem o padrão da empresa e
  // ficam no dia de serviço anterior como "24:00", "24:30" etc.
  time: string
  // Marcadores que aparecem colados ao horário, ex.: ["K"], ["KR"], ["SM"], ["C", "EXTRA"].
  markers: string[]
}

export interface BusLine {
  code: string
  name: string
  priority: boolean
  departures: Record<DayType, Departure[]>
}

export interface ScheduleData {
  // "live" quando veio do site agora; "snapshot" quando caiu no JSON commitado.
  source: 'live' | 'snapshot'
  // ISO 8601 do momento em que os dados foram obtidos.
  fetchedAt: string
  lines: BusLine[]
}
