export const eventCities = ['abuja', 'lagos'] as const
export type EventCity = typeof eventCities[number]

export const cityLabels: Record<EventCity, string> = {
  abuja: 'Abuja',
  lagos: 'Lagos'
}

export const isEventCity = (value: string | undefined): value is EventCity =>
  eventCities.some(city => city === value)

export const evidenceLabels = {
  organiser: 'Organiser / tickets',
  reported: 'Reported listing',
  unverified: 'Unverified',
  corrected: 'Date corrected',
  conflict: 'Status conflict'
} as const

export type EvidenceStatus = keyof typeof evidenceLabels
