// src/database/models/Member.ts
/**
 * Modelo Member
 * Representa un miembro dentro de un Household
 */
import { Model } from '@nozbe/watermelondb'
import { date, field, relation } from '@nozbe/watermelondb/decorators'

export default class Member extends Model {
  static table = 'members'
  static associations = {
    household: { type: 'belongs_to' as const, key: 'household_id' },
    paid_expenses: { type: 'has_many' as const, foreignKey: 'paid_by_id' },
    payments_from: { type: 'has_many' as const, foreignKey: 'from_member_id' },
    payments_to: { type: 'has_many' as const, foreignKey: 'to_member_id' }
  }

  // Campos básicos
  @field('household_id') declare householdId: string
  @field('name') declare name: string
  @field('monthly_income') declare monthlyIncome: number
  @field('role') declare role: string // 'admin', 'member'

  // Auditoría
  @date('created_at') declare createdAt: number
  @date('updated_at') declare updatedAt: number

  // Relaciones
  @relation('household', 'household_id') declare household: any
  @relation('paid_expenses', 'paid_by_id') declare paidExpenses: any
  @relation('payments_from', 'from_member_id') declare paymentsFrom: any
  @relation('payments_to', 'to_member_id') declare paymentsTo: any
}
