const money = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' })
const date = new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })
const dateTime = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeStyle: 'short' })

export const formatMoney = (n: number) => money.format(n)
export const formatDate = (iso: string) => date.format(new Date(iso.slice(0, 10) + 'T00:00:00Z'))
export const formatDateTime = (iso: string) => dateTime.format(new Date(iso))
export const toInputDate = (iso: string) => iso.slice(0, 10)
export const todayInputDate = () => {
  const d = new Date()
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}
