const todayFormat = new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'long' })

export function formatToday(date: Date): string {
  return todayFormat.format(date).toUpperCase()
}

export function formatActivityDate(isoDate: string): string {
  return new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(isoDate))
}
