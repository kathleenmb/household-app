// src/database/models/Expense.ts
/**
 * Modelo Expense
 * Representa un gasto compartido dentro de un Household
 */
import { Model } from '@nozbe/watermelondb'
import { date, field, json, relation } from '@nozbe/watermelondb/decorators'
import type { ExpenseDistribution } from './types'

export default class Expense extends Model {
  static table = 'expenses'
  static associations = {
    household: { type: 'belongs_to' as const, key: 'household_id' },
    paid_by: { type: 'belongs_to' as const, key: 'paid_by_id' },
    payments: { type: 'has_many' as const, foreignKey: 'expense_id' }
  }

  // Campos básicos
  @field('household_id') declare householdId: string
  @field('category') declare category: string
  @field('amount') declare amount: number
  @field('description') declare description: string
  @field('paid_by_id') declare paidById: string
  @date('date') declare date: number
  @json('distribution_data', (json: any) => json as ExpenseDistribution) declare distributionData: ExpenseDistribution
  @field('status') declare status: string // 'pending', 'paid', 'disputed'
  @field('receipt_uri') declare receiptUri: string

  // Auditoría
  @date('created_at') declare createdAt: number
  @date('updated_at') declare updatedAt: number

  // Relaciones
  @relation('household', 'household_id') declare household: any
  @relation('paid_by', 'paid_by_id') declare paidBy: any
  @relation('payments', 'expense_id') declare payments: any
}
