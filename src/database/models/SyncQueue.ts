// src/database/models/SyncQueue.ts
import { Model } from '@nozbe/watermelondb'
import { date, field, json } from '@nozbe/watermelondb/decorators'

/**
 * Modelo SyncQueue
 * Tabla de control para sincronización offline-first
 * Registra todas las operaciones que necesitan sincronizarse con el backend
 */
export default class SyncQueue extends Model {
  static table = 'sync_queue'
  static associations = {} // Sin relaciones directas, es una tabla de control

  // Campos básicos
  @field('operation') operation!: string // 'create', 'update', 'delete'
  @field('table_name') tableName!: string // Tabla afectada: 'expenses', 'members', etc.
  @field('record_id') recordId!: string // ID del record que se modificó
  @json('payload', json => json) payload!: any // Datos completos para sincronizar

  // Reintentos
  @field('attempts') attempts!: number // Número de intentos de sincronización
  @field('status') status!: string // 'pending', 'syncing', 'failed', 'synced'
  @field('error') error!: string // Mensaje de error en caso de fallos

  // Auditoría
  @date('created_at') createdAt!: number
}
