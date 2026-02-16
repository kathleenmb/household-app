/**
 * Utility para calcular distribución de gastos
 * Soporta tres modelos: partes iguales, proporcional al ingreso, y mixto
 */

export type DistributionModel = 'equal' | 'proportional' | 'mixed'

export interface DistributionResult {
  memberId: string
  memberName: string
  share: number
}

export interface MemberForDistribution {
  id: string
  name: string
  monthlyIncome?: number
}

/**
 * Distribuir gasto en partes iguales entre todos los miembros
 * @param amount - Monto total del gasto
 * @param members - Lista de miembros participantes
 * @returns Array con la distribución para cada miembro
 */
export function distributeEqual(
  amount: number,
  members: MemberForDistribution[]
): DistributionResult[] {
  if (members.length === 0) return []

  const sharePerMember = amount / members.length

  return members.map((member) => ({
    memberId: member.id,
    memberName: member.name,
    share: sharePerMember
  }))
}

/**
 * Distribuir gasto proporcional al ingreso mensual
 * Quien gana más paga más proporcionalmente
 * @param amount - Monto total del gasto
 * @param members - Lista de miembros con ingreso
 * @returns Array con la distribución para cada miembro
 */
export function distributeProportional(
  amount: number,
  members: MemberForDistribution[]
): DistributionResult[] {
  if (members.length === 0) return []

  // Calcular ingreso total
  const totalIncome = members.reduce((sum, m) => sum + (m.monthlyIncome || 0), 0)

  // Si no hay ingresos registrados, distribuir en partes iguales
  if (totalIncome === 0) {
    return distributeEqual(amount, members)
  }

  // Distribuir proporcionalmente al ingreso
  return members.map((member) => ({
    memberId: member.id,
    memberName: member.name,
    share: (member.monthlyIncome || 0) > 0
      ? (amount * (member.monthlyIncome || 0)) / totalIncome
      : 0
  }))
}

/**
 * Distribuir gasto en modo mixto
 * Combina 80% partes iguales + 20% proporcional al ingreso
 * @param amount - Monto total del gasto
 * @param members - Lista de miembros
 * @returns Array con la distribución para cada miembro
 */
export function distributeMixed(
  amount: number,
  members: MemberForDistribution[]
): DistributionResult[] {
  if (members.length === 0) return []

  const equalDistribution = distributeEqual(amount, members)
  const proportionalDistribution = distributeProportional(amount, members)

  // Combinar 80% partes iguales + 20% proporcional
  return members.map((member, index) => ({
    memberId: member.id,
    memberName: member.name,
    share:
      (equalDistribution[index]?.share || 0) * 0.8 +
      (proportionalDistribution[index]?.share || 0) * 0.2
  }))
}

/**
 * Distribuir gasto según el modelo seleccionado
 * @param model - Modelo de distribución ('equal' | 'proportional' | 'mixed')
 * @param amount - Monto total del gasto
 * @param members - Lista de miembros
 * @returns Array con la distribución para cada miembro
 */
export function distributeExpense(
  model: DistributionModel,
  amount: number,
  members: MemberForDistribution[]
): DistributionResult[] {
  switch (model) {
    case 'equal':
      return distributeEqual(amount, members)
    case 'proportional':
      return distributeProportional(amount, members)
    case 'mixed':
      return distributeMixed(amount, members)
    default:
      return distributeEqual(amount, members)
  }
}

/**
 * Validar que la distribución sea correcta (suma total = monto original)
 * @param distribution - Distribución calculada
 * @param originalAmount - Monto original
 * @param tolerance - Tolerancia para errores de redondeo (default: 0.01)
 * @returns boolean indicando si la distribución es válida
 */
export function validateDistribution(
  distribution: DistributionResult[],
  originalAmount: number,
  tolerance: number = 0.01
): boolean {
  const total = distribution.reduce((sum, item) => sum + item.share, 0)
  return Math.abs(total - originalAmount) <= tolerance
}
