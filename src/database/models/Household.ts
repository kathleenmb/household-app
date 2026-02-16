// src/database/models/Household.ts
/**
 * Modelo Household
 * Representa un grupo de personas que comparten gastos
 */
import { Model } from '@nozbe/watermelondb'
import { date, field, relation } from '@nozbe/watermelondb/decorators'

export default class Household extends Model {
  static table = 'households'
  static associations = {
    members: { type: 'has_many' as const, foreignKey: 'household_id' },
    household_expenses: { type: 'has_many' as const, foreignKey: 'household_id' }
  }

  // Campos básicos
  @field('name') declare name: string // Nombre (ej: "Casa González")
  @field('distribution_model') declare distributionModel: string // 'equal', 'proportional', 'mixed'
  @field('share_code') declare shareCode: string // UUID para compartir entre dispositivos

  // Auditoría
  @date('created_at') declare createdAt: number
  @date('updated_at') declare updatedAt: number

  // Relaciones
  @relation('members', 'household_id') declare members: any
  @relation('household_expenses', 'household_id') declare expenses: any
}
