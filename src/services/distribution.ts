// src/services/distribution.ts
/**
 * DistributionCalculator
 * Servicio para calcular cómo se distribuyen los gastos entre miembros
 * Estrategias: equal (igualitario), proportional (por ingresos), mixed (por categoría)
 */

import { Member } from '@/src/database/models'
import {
  DistributionModel,
  DistributionSplit,
  ExpenseDistribution
} from '@/src/database/models/types'

/**
 * Categorías de gastos y sus modelos de distribución por defecto
 */
const CATEGORY_DISTRIBUTION_MODELS: Record<string, DistributionModel> = {
  rent: 'proportional', // Renta por ingresos
  groceries: 'equal', // Abarrotes igual
  utilities: 'equal', // Servicios igual
  entertainment: 'equal', // Entretenimiento igual
  transportation: 'equal', // Transporte igual
  healthcare: 'proportional', // Salud por ingresos
  other: 'equal'
}

/**
 * Calcular distribución igualitaria
 * Cada persona paga lo mismo
 */
export function calculateEqual(
  amount: number,
  memberIds: string[]
): ExpenseDistribution {
  if (memberIds.length === 0) {
    return {
      type: 'equal',
      splits: [],
      total: amount
    }
  }

  const perPerson = amount / memberIds.length

  const splits: DistributionSplit[] = memberIds.map((memberId) => ({
    member_id: memberId,
    member_name: '', // Se llena después en el hook
    amount: parseFloat(perPerson.toFixed(2)),
    percentage: parseFloat((100 / memberIds.length).toFixed(2))
  }))

  return {
    type: 'equal',
    splits,
    total: amount
  }
}

/**
 * Calcular distribución proporcional por ingresos
 * Quien gana más, paga más
 */
export function calculateProportional(
  amount: number,
  members: Array<Member | { id: string; monthlyIncome: number | null }>
): ExpenseDistribution {
  if (members.length === 0) {
    return {
      type: 'proportional',
      splits: [],
      total: amount
    }
  }

  // Calcular ingreso total
  const totalIncome = members.reduce((sum, m) => {
    const income = (m as any).monthlyIncome || 0
    return sum + income
  }, 0)

  // Si nadie tiene ingreso registrado, fallback a equal
  if (totalIncome === 0) {
    return calculateEqual(
      amount,
      members.map((m) => m.id)
    )
  }

  const splits: DistributionSplit[] = members.map((member) => {
    const income = (member as any).monthlyIncome || 0
    const percentage = (income / totalIncome) * 100
    const memberAmount = (amount * percentage) / 100

    return {
      member_id: member.id,
      member_name: '',
      amount: parseFloat(memberAmount.toFixed(2)),
      percentage: parseFloat(percentage.toFixed(2))
    }
  })

  return {
    type: 'proportional',
    splits,
    total: amount
  }
}

/**
 * Calcular distribución mixta según la categoría
 * Algunas categorías son equal (abarrotes), otras proportional (renta)
 */
export function calculateMixed(
  amount: number,
  category: string,
  members: Array<Member | { id: string; monthlyIncome: number | null }>,
  householdDistributionModel?: DistributionModel
): ExpenseDistribution {
  // Determinar modelo según categoría o usar el del household
  let model = CATEGORY_DISTRIBUTION_MODELS[category.toLowerCase()] || 'equal'
  if (householdDistributionModel) {
    model = householdDistributionModel
  }

  // Delegar al calculador correspondiente
  if (model === 'proportional') {
    return calculateProportional(amount, members)
  } else {
    return calculateEqual(
      amount,
      members.map((m) => m.id)
    )
  }
}

/**
 * Generar Payments desde una distribución de gastos
 *
 * Lógica:
 * - Si Juan pagó $100 y la distribución es: Juan=$50, María=$50
 * - Significa: Juan pagó su parte + la de María
 * - Payment: from=María, to=Juan, amount=$50
 *
 * - Si Juan pagó $100 y la distribución es: Juan=$60, María=$40
 * - Payment: from=María, to=Juan, amount=$40
 *
 * NO crear payments donde fromMemberId === toMemberId
 */
export function generatePayments(
  expenseId: string,
  paidByMemberId: string,
  paidByMemberName: string,
  distribution: ExpenseDistribution,
  dueDate: number = Date.now() + 7 * 24 * 60 * 60 * 1000 // Default: 7 días
): Array<{
  expenseId: string
  fromMemberId: string
  toMemberId: string
  amount: number
  dueDate: number
}> {
  const payments: Array<{
    expenseId: string
    fromMemberId: string
    toMemberId: string
    amount: number
    dueDate: number
  }> = []

  // Para cada persona en la distribución
  for (const split of distribution.splits) {
    const memberId = split.member_id

    // No crear payment si es la misma persona que pagó
    if (memberId === paidByMemberId) {
      continue
    }

    // Esta persona debe pagar su parte a quien pagó
    payments.push({
      expenseId,
      fromMemberId: memberId,
      toMemberId: paidByMemberId,
      amount: split.amount,
      dueDate
    })
  }

  return payments
}

/**
 * Validar que la distribución sea válida
 * (suma de amounts debe ser aproximadamente igual al total, permitiendo redondeo)
 */
export function validateDistribution(distribution: ExpenseDistribution): boolean {
  if (distribution.splits.length === 0) {
    return distribution.total === 0
  }

  const sum = distribution.splits.reduce((total, split) => total + split.amount, 0)

  // Permitir margen de error de 0.01 por redondeo
  return Math.abs(sum - distribution.total) < 0.01
}

/**
 * Calcular balance de un usuario basado en sus payments
 *
 * Balance positivo = alguien le debe dinero
 * Balance negativo = él debe dinero
 */
export function calculateUserBalance(
  payments: Array<{
    fromMemberId: string
    toMemberId: string
    amount: number
    status: string
  }>,
  userId: string
): number {
  let balance = 0

  for (const payment of payments) {
    // Solo contar payments pending u overdue
    if (payment.status !== 'pending' && payment.status !== 'overdue') {
      continue
    }

    // Si él debe (es el fromMemberId)
    if (payment.fromMemberId === userId) {
      balance -= payment.amount
    }

    // Si le deben (es el toMemberId)
    if (payment.toMemberId === userId) {
      balance += payment.amount
    }
  }

  return parseFloat(balance.toFixed(2))
}

/**
 * Agrupar pagos por miembro para vista de "quién debe cuánto a quién"
 */
export function groupPaymentsByMember(
  payments: Array<{
    fromMemberId: string
    fromMemberName: string
    toMemberId: string
    toMemberName: string
    amount: number
    status: string
  }>
): Map<string, { owedBy: number; owedTo: number }> {
  const map = new Map<string, { owedBy: number; owedTo: number }>()

  for (const payment of payments) {
    // Solo contar pending u overdue
    if (payment.status !== 'pending' && payment.status !== 'overdue') {
      continue
    }

    // Inicializar si no existe
    if (!map.has(payment.fromMemberId)) {
      map.set(payment.fromMemberId, { owedBy: 0, owedTo: 0 })
    }
    if (!map.has(payment.toMemberId)) {
      map.set(payment.toMemberId, { owedBy: 0, owedTo: 0 })
    }

    // Actualizar contadores
    const fromMember = map.get(payment.fromMemberId)!
    const toMember = map.get(payment.toMemberId)!

    fromMember.owedBy += payment.amount
    toMember.owedTo += payment.amount
  }

  return map
}

export const DistributionCalculator = {
  calculateEqual,
  calculateProportional,
  calculateMixed,
  generatePayments,
  validateDistribution,
  calculateUserBalance,
  groupPaymentsByMember
}
