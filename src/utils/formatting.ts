// src/utils/formatting.ts
/**
 * Utilidades de formateo para la UI
 * Formatea moneda, fechas, nombres, etc.
 */

import { format, formatDistance } from 'date-fns'
import { es } from 'date-fns/locale'

/**
 * Formatear número como moneda
 * @param amount - Monto a formatear
 * @param currency - Código de moneda (USD, MXN, COP, etc)
 * @returns String formateado: "$125.50", "$1,250.00"
 */
export function formatCurrency(amount: number, currency: string = 'USD'): string {
  const formatter = new Intl.NumberFormat('es-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })

  return formatter.format(amount)
}

/**
 * Formatear timestamp como fecha relativa
 * @param timestamp - Timestamp en milisegundos
 * @returns String relativo: "Hace 2 días", "Hace 1 hora"
 */
export function formatDate(timestamp: number): string {
  try {
    return formatDistance(new Date(timestamp), new Date(), {
      addSuffix: true,
      locale: es
    })
  } catch (error) {
    console.error('Error formateando fecha relativa:', error)
    return 'Fecha desconocida'
  }
}

/**
 * Formatear timestamp como fecha completa
 * @param timestamp - Timestamp en milisegundos
 * @returns String: "15 Feb 2025", "01 de febrero de 2025"
 */
export function formatDateFull(timestamp: number): string {
  try {
    return format(new Date(timestamp), "d 'de' MMMM 'de' yyyy", {
      locale: es
    })
  } catch (error) {
    console.error('Error formateando fecha completa:', error)
    return 'Fecha desconocida'
  }
}

/**
 * Formatear timestamp como fecha corta
 * @param timestamp - Timestamp en milisegundos
 * @returns String: "15/02/25"
 */
export function formatDateShort(timestamp: number): string {
  try {
    return format(new Date(timestamp), 'dd/MM/yy', {
      locale: es
    })
  } catch (error) {
    console.error('Error formateando fecha corta:', error)
    return 'Fecha desconocida'
  }
}

/**
 * Obtener iniciales de un nombre
 * @param name - Nombre completo
 * @returns Iniciales: "Juan Pérez" → "JP"
 */
export function getInitials(name: string): string {
  if (!name || name.trim().length === 0) {
    return '?'
  }

  const parts = name.trim().split(' ')
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  }

  return name.substring(0, 2).toUpperCase()
}

/**
 * Categorías de gastos disponibles
 */
export type ExpenseCategory =
  | 'rent'
  | 'utilities'
  | 'groceries'
  | 'cleaning'
  | 'internet'
  | 'entertainment'
  | 'transportation'
  | 'healthcare'
  | 'other'

/**
 * Obtener label de categoría
 * @param category - Categoría del gasto
 * @returns Label en español: "rent" → "Renta"
 */
export function getCategoryLabel(category: string): string {
  const labels: Record<string, string> = {
    rent: 'Renta',
    utilities: 'Servicios',
    groceries: 'Abarrotes',
    cleaning: 'Limpieza',
    internet: 'Internet',
    entertainment: 'Entretenimiento',
    transportation: 'Transporte',
    healthcare: 'Salud',
    other: 'Otro'
  }

  return labels[category.toLowerCase()] || 'Otro'
}

/**
 * Obtener icono de categoría (nombre de icono lucide)
 * @param category - Categoría del gasto
 * @returns Nombre del icono: "rent" → "home"
 */
export function getCategoryIcon(category: string): string {
  const icons: Record<string, string> = {
    rent: 'home',
    utilities: 'zap',
    groceries: 'shopping-cart',
    cleaning: 'sparkles',
    internet: 'wifi',
    entertainment: 'music',
    transportation: 'car',
    healthcare: 'heart',
    other: 'file-text'
  }

  return icons[category.toLowerCase()] || 'file-text'
}

/**
 * Obtener color para un status de gasto
 * @param status - Status del gasto o pago
 * @returns Color hex: "pending" → "#FFA500"
 */
export function getStatusColor(status?: string): string {
  if (!status) return '#757575'

  const colors: Record<string, string> = {
    pending: '#FFA500', // Naranja
    overdue: '#B00020', // Rojo (error)
    paid: '#00C853', // Verde (success)
    registered: '#2196F3', // Azul (registrado)
    synced: '#00C853',
    syncing: '#2196F3',
    failed: '#B00020'
  }

  return colors[status.toLowerCase()] || '#757575'
}

/**
 * Obtener label de status
 * @param status - Status del gasto o pago
 * @returns Label en español
 */
export function getStatusLabel(status?: string): string {
  if (!status) return 'Desconocido'

  const labels: Record<string, string> = {
    pending: 'Pendiente',
    overdue: 'Vencido',
    paid: 'Pagado',
    registered: 'Registrado',
    synced: 'Sincronizado',
    syncing: 'Sincronizando',
    failed: 'Error',
    disputed: 'Disputado'
  }

  return labels[status.toLowerCase()] || 'Desconocido'
}

/**
 * Obtener rol label
 * @param role - Rol del miembro
 * @returns Label en español
 */
export function getRoleLabel(role: string): string {
  const labels: Record<string, string> = {
    admin: 'Administrador',
    member: 'Miembro'
  }

  return labels[role.toLowerCase()] || 'Miembro'
}

/**
 * Formatear número con separadores de miles
 * @param number - Número a formatear
 * @returns String formateado: "1234" → "1,234"
 */
export function formatNumber(number: number): string {
  return number.toLocaleString('es-US')
}

/**
 * Truncar texto con puntos suspensivos
 * @param text - Texto a truncar
 * @param maxLength - Longitud máxima
 * @returns Texto truncado: "Texto muy largo..." → "Texto muy..."
 */
export function truncateText(text: string, maxLength: number = 30): string {
  if (text.length <= maxLength) {
    return text
  }

  return text.substring(0, maxLength) + '...'
}

/**
 * Obtener color para el avatar basado en el nombre
 * Genera un color consistente para cada nombre
 */
export function getAvatarColor(name: string): string {
  const colors = [
    '#FF6B6B', // Red
    '#4ECDC4', // Teal
    '#45B7D1', // Blue
    '#FFA07A', // Salmon
    '#98D8C8', // Mint
    '#F7DC6F', // Yellow
    '#BB8FCE', // Purple
    '#85C1E2', // Light Blue
    '#F8B88B', // Peach
    '#ABEBC6'  // Green
  ]

  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }

  const index = Math.abs(hash) % colors.length
  return colors[index]
}
