// src/database/models/Payment.ts
/**
 * Modelo Payment
 * Representa una obligación de pago entre miembros
 */
import { Model } from '@nozbe/watermelondb'
import { date, field, relation } from '@nozbe/watermelondb/decorators'

export default class Payment extends Model {
  static table = 'payments'
  static associations = {
    expense: { type: 'belongs_to' as const, key: 'expense_id' },
    from_member: { type: 'belongs_to' as const, key: 'from_member_id' },
    to_member: { type: 'belongs_to' as const, key: 'to_member_id' }
  }

  // Campos básicos
  @field('expense_id') declare expenseId: string
  @field('from_member_id') declare fromMemberId: string
  @field('to_member_id') declare toMemberId: string
  @field('amount') declare amount: number
  @date('due_date') declare dueDate: number
  @date('paid_date') declare paidDate?: number
  @field('status') declare status: string // 'pending', 'paid', 'overdue'

  // Auditoría
  @date('created_at') declare createdAt: number
  @date('updated_at') declare updatedAt: number

  // Relaciones
  @relation('expense', 'expense_id') declare expense: any
  @relation('from_member', 'from_member_id') declare fromMember: any
  @relation('to_member', 'to_member_id') declare toMember: any
}
