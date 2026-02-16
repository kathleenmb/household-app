// src/database/models/types.ts
// Tipos TypeScript para los modelos de base de datos

/**
 * Tipos de distribución de gastos
 */
export type DistributionModel = 'equal' | 'proportional' | 'mixed'

/**
 * Roles dentro de un Household
 */
export type MemberRole = 'admin' | 'member'

/**
 * Estados de un gasto
 */
export type ExpenseStatus = 'pending' | 'paid' | 'disputed'

/**
 * Estados de un pago
 */
export type PaymentStatus = 'pending' | 'paid' | 'overdue'

/**
 * Datos de distribución para un gasto
 * Array de splits mostrando quién debe pagar qué
 */
export interface DistributionSplit {
  member_id: string
  member_name: string
  amount: number
  percentage: number
}

/**
 * Datos de distribución almacenados en Expense.distribution_data
 */
export interface ExpenseDistribution {
  type: DistributionModel
  splits: DistributionSplit[]
  total: number
}

/**
 * Interfaz de Household para TypeScript
 */
export interface IHousehold {
  id: string
  name: string
  distributionModel: DistributionModel
  shareCode: string
  createdAt: number
  updatedAt: number
}

/**
 * Interfaz de Member para TypeScript
 */
export interface IMember {
  id: string
  householdId: string
  name: string
  monthlyIncome: number | null
  role: MemberRole
  createdAt: number
  updatedAt: number
}

/**
 * Interfaz de Expense para TypeScript
 */
export interface IExpense {
  id: string
  householdId: string
  category: string
  amount: number
  description: string | null
  paidById: string
  date: number
  distributionData: ExpenseDistribution
  status: ExpenseStatus
  createdAt: number
  updatedAt: number
}

/**
 * Interfaz de Payment para TypeScript
 */
export interface IPayment {
  id: string
  expenseId: string
  fromMemberId: string
  toMemberId: string
  amount: number
  dueDate: number
  paidDate: number | null
  status: PaymentStatus
  createdAt: number
  updatedAt: number
}

// ============================================================================
// INPUT TYPES PARA CRUD OPERATIONS
// ============================================================================

/**
 * Input para crear un nuevo Household
 */
export interface CreateHouseholdInput {
  name: string
  distributionModel?: DistributionModel
}

/**
 * Input para actualizar un Household
 */
export interface UpdateHouseholdInput {
  name?: string
  distributionModel?: DistributionModel
}

/**
 * Input para crear un nuevo Member
 */
export interface CreateMemberInput {
  householdId: string
  name: string
  monthlyIncome?: number
  role?: MemberRole
}

/**
 * Input para actualizar un Member
 */
export interface UpdateMemberInput {
  name?: string
  monthlyIncome?: number
  role?: MemberRole
}

/**
 * Input para crear un nuevo Expense
 */
export interface CreateExpenseInput {
  householdId: string
  category: string
  amount: number
  description?: string
  paidById: string
  date?: number
  distributionModel?: DistributionModel
  memberIds?: string[]
}

/**
 * Input para actualizar un Expense
 */
export interface UpdateExpenseInput {
  category?: string
  amount?: number
  description?: string
  paidById?: string
  date?: number
  status?: ExpenseStatus
  distributionModel?: DistributionModel
  memberIds?: string[]
}

/**
 * Input para crear un Payment
 */
export interface CreatePaymentInput {
  expenseId: string
  fromMemberId: string
  toMemberId: string
  amount: number
  dueDate: number
}

/**
 * Input para actualizar Payment status
 */
export interface UpdatePaymentInput {
  status?: PaymentStatus
  paidDate?: number
}

/**
 * Datos para importar/exportar (sincronización manual)
 */
export interface HouseholdExportData {
  household: IHousehold
  members: IMember[]
  expenses: IExpense[]
  payments: IPayment[]
  exportedAt: number
}
