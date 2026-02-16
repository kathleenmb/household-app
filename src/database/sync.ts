// src/database/sync.ts
/**
 * SyncService
 * Maneja la sincronización offline-first entre la base de datos local (WatermelonDB)
 * y el backend remoto. Implementa queue FIFO, exponential backoff, conflict resolution.
 */

import { database } from './index'
import { Q } from '@nozbe/watermelondb'
import AsyncStorage from '@react-native-async-storage/async-storage'
// import axios from 'axios' // TODO: Integrar con NestJS backend

// ============================================================================
// TIPOS
// ============================================================================

export type SyncOperation = 'create' | 'update' | 'delete'
export type SyncTableName = 'households' | 'members' | 'expenses' | 'payments'
export type SyncStatusValue = 'idle' | 'syncing' | 'error'
export type QueueItemStatus = 'pending' | 'syncing' | 'synced' | 'failed'

export interface SyncQueueItem {
  id: string
  operation: SyncOperation
  tableName: SyncTableName
  recordId: string
  payload: Record<string, any>
  attempts: number
  status: QueueItemStatus
  error?: string
  createdAt: number
}

export interface PullResponse {
  households: any[]
  members: any[]
  expenses: any[]
  payments: any[]
  timestamp: string
}

// Callbacks para observables
export type SyncStatusCallback = (status: SyncStatusValue) => void
export type PendingCountCallback = (count: number) => void
export type LastSyncedAtCallback = (timestamp: number | null) => void

// Constantes
const SYNC_STORAGE_KEY = 'household_app_last_synced_at'
// const API_BASE_URL = 'http://localhost:3000/api' // TODO: Configurar desde env cuando se integre backend
// const SYNC_TIMEOUT = 10000 // TODO: 10 segundos para sync requests - usar cuando se integre backend
// const PULL_TIMEOUT = 30000 // TODO: 30 segundos para pull completo - usar cuando se integre backend
const MAX_RETRY_ATTEMPTS = 5
const SYNC_INTERVAL = 30000 // 30 segundos para sync en background
const BATCH_SIZE = 10 // Agrupar en batches de 10
const DEBOUNCE_TIME = 5000 // 5 segundos para debounce de cambios al mismo record

// Exponential backoff delays en ms
const RETRY_DELAYS = [1000, 2000, 4000, 8000, 16000]

// ============================================================================
// SYNC SERVICE
// ============================================================================

class SyncService {
  private syncInterval: NodeJS.Timeout | null = null
  private isSyncing = false
  private isOnline = true
  private syncStatus: SyncStatusValue = 'idle'
  private pendingCount = 0
  private lastSyncedAt: number | null = null

  // Callbacks para observables
  private statusCallbacks: Set<SyncStatusCallback> = new Set()
  private pendingCountCallbacks: Set<PendingCountCallback> = new Set()
  private lastSyncedAtCallbacks: Set<LastSyncedAtCallback> = new Set()

  // Debounce map: recordId -> timeout ID
  private debounceMap: Map<string, NodeJS.Timeout> = new Map()

  /**
   * Inicializar el servicio de sincronización
   */
  async initialize() {
    try {
      console.debug('SyncService: Inicializando...')

      // Cargar último timestamp sincronizado
      const lastSyncStr = await AsyncStorage.getItem(SYNC_STORAGE_KEY)
      if (lastSyncStr) {
        this.lastSyncedAt = parseInt(lastSyncStr, 10)
      }

      // TODO: Integrar NetInfo cuando el proyecto esté configurado
      // Por ahora asumimos que estamos online
      this.isOnline = true

      // Iniciar sync periódico en background
      this.startBackgroundSync()

      // Cargar conteo de items pendientes
      await this.updatePendingCount()

      this.emit('status', 'idle')
      console.debug('SyncService: Inicialización completada')

      return () => {
        // Unsubscribe function (para NetInfo cuando se agregue)
      }
    } catch (error) {
      console.error('SyncService: Error durante inicialización', error)
      this.emit('status', 'error')
      throw error
    }
  }

  /**
   * Agregar una operación a la cola de sincronización
   * Implementa debounce: si hay cambios al mismo record en <5s, solo guardar el último
   */
  async addToQueue(
    operation: SyncOperation,
    tableName: SyncTableName,
    record: any
  ): Promise<void> {
    try {
      const recordId = record.id
      const debounceKey = `${tableName}:${recordId}`

      // Cancelar timeout anterior para este record
      if (this.debounceMap.has(debounceKey)) {
        clearTimeout(this.debounceMap.get(debounceKey)!)
      }

      // Esperar DEBOUNCE_TIME antes de agregar a la queue
      const timeoutId = setTimeout(async () => {
        try {
          await this._addToQueueImmediate(operation, tableName, record)
          this.debounceMap.delete(debounceKey)
        } catch (error) {
          console.error(`SyncService: Error agregando ${tableName}:${recordId} a queue`, error)
        }
      }, DEBOUNCE_TIME)

      this.debounceMap.set(debounceKey, timeoutId)
    } catch (error) {
      console.error('SyncService: Error en addToQueue', error)
    }
  }

  /**
   * Agregar inmediatamente a la queue (sin debounce)
   */
  private async _addToQueueImmediate(
    operation: SyncOperation,
    tableName: SyncTableName,
    record: any
  ): Promise<void> {
    try {
      const payload = this._recordToPayload(record)

      await database.write(async () => {
        await database.collections.get('sync_queue').create((item: any) => {
          item.operation = operation
          item.tableName = tableName
          item.recordId = record.id
          item.payload = JSON.stringify(payload)
          item.attempts = 0
          item.status = 'pending'
          item.error = undefined
        })
      })

      console.debug(`SyncService: Agregado a queue [${operation}] ${tableName}:${record.id}`)

      // Actualizar conteo y notificar
      await this.updatePendingCount()

      // Intentar sincronizar si está online
      if (this.isOnline && !this.isSyncing) {
        setImmediate(() => this.syncIfOnline())
      }
    } catch (error) {
      console.error('SyncService: Error en _addToQueueImmediate', error)
      throw error
    }
  }

  /**
   * Convertir un record de WatermelonDB a payload para API
   */
  private _recordToPayload(record: any): Record<string, any> {
    const payload: Record<string, any> = {}

    for (const key in record) {
      // Excluir propiedades internas de WatermelonDB
      if (
        key.startsWith('_') ||
        key === 'id' ||
        key === 'collection' ||
        typeof record[key] === 'function'
      ) {
        continue
      }

      const value = record[key]

      // Convertir observables a valores
      if (value && typeof value === 'object' && '_value' in value) {
        payload[key] = (value as any)._value
      } else {
        payload[key] = value
      }
    }

    return payload
  }

  /**
   * Procesar la cola de sincronización FIFO con exponential backoff
   */
  async processSyncQueue(): Promise<void> {
    if (this.isSyncing) {
      console.debug('SyncService: Ya hay un sync en progreso, ignorando...')
      return
    }

    if (!this.isOnline) {
      console.debug('SyncService: Sin conexión, no procesando queue')
      return
    }

    this.isSyncing = true
    this.emit('status', 'syncing')

    try {
      // Obtener todos los items en estado 'pending' en orden FIFO
      const queueCollection = database.collections.get('sync_queue')
      const pendingItems = await queueCollection
        .query(Q.where('status', Q.eq('pending')), Q.sortBy('created_at', Q.asc))
        .fetch()

      if (pendingItems.length === 0) {
        console.debug('SyncService: Queue vacía')
        this.emit('status', 'idle')
        return
      }

      console.debug(`SyncService: Procesando ${pendingItems.length} items`)

      // Procesar en batches
      const batches = this._createBatches(pendingItems, BATCH_SIZE)

      for (const batch of batches) {
        await Promise.allSettled(batch.map((item) => this._syncItem(item)))
        await this._delay(500)
      }

      // Guardar timestamp de última sincronización exitosa
      this.lastSyncedAt = Date.now()
      await AsyncStorage.setItem(SYNC_STORAGE_KEY, this.lastSyncedAt.toString())
      this.emit('lastSyncedAt', this.lastSyncedAt)

      console.debug('SyncService: Queue sincronizada exitosamente')
      this.emit('status', 'idle')
    } catch (error) {
      console.error('SyncService: Error procesando queue', error)
      this.emit('status', 'error')
    } finally {
      this.isSyncing = false
    }
  }

  /**
   * Sincronizar un item individual
   */
  private async _syncItem(queueItem: any): Promise<void> {
    try {
      const operation = queueItem.operation
      const tableName = queueItem.tableName
      const recordId = queueItem.recordId
      const payload = JSON.parse(queueItem.payload)
      const attempts = queueItem.attempts

      // Actualizar estado a 'syncing'
      await database.write(async () => {
        await queueItem.update((item: any) => {
          item.status = 'syncing'
        })
      })

      console.debug(
        `SyncService: Sincronizando [${operation}] ${tableName}:${recordId} (${attempts + 1}/${MAX_RETRY_ATTEMPTS})`
      )

      // Ejecutar operación según tipo
      switch (operation) {
        case 'create':
          await this._pushCreate(tableName, recordId, payload, queueItem)
          break
        case 'update':
          await this._pushUpdate(tableName, recordId, payload, queueItem)
          break
        case 'delete':
          await this._pushDelete(tableName, recordId, queueItem)
          break
      }
    } catch (error) {
      await this._handleSyncError(error, queueItem)
    }
  }

  /**
   * Crear un record en el servidor
   */
  private async _pushCreate(
    tableName: SyncTableName,
    recordId: string,
    payload: any,
    queueItem: any
  ): Promise<void> {
    try {
      // TODO: Implementar cuando el backend esté listo
      // const response = await axios.post(
      //   `${API_BASE_URL}/${tableName}`,
      //   payload,
      //   {
      //     timeout: SYNC_TIMEOUT,
      //     headers: { Authorization: `Bearer ${await getToken()}` }
      //   }
      // )

      // Mock: simular éxito
      const response = {
        data: {
          id: `server-${Date.now()}`,
          ...payload
        }
      }

      // Actualizar remote_id en el record local
      const collection = database.collections.get(tableName)
      const record = await collection.find(recordId)
      await database.write(async () => {
        await record.update((r: any) => {
          r.remoteId = response.data.id
          r.syncedAt = Date.now()
        })
      })

      // Marcar como synced
      await database.write(async () => {
        await queueItem.update((item: any) => {
          item.status = 'synced'
        })
      })

      console.debug(`SyncService: CREATE exitoso ${tableName}:${recordId}`)
    } catch (error) {
      throw error
    }
  }

  /**
   * Actualizar un record en el servidor
   */
  private async _pushUpdate(
    tableName: SyncTableName,
    recordId: string,
    _payload: any, // Será usado cuando se integre el backend
    queueItem: any
  ): Promise<void> {
    try {
      // TODO: Implementar cuando el backend esté listo
      // const response = await axios.put(
      //   `${API_BASE_URL}/${tableName}/${remoteId}`,
      //   payload,
      //   {
      //     timeout: SYNC_TIMEOUT,
      //     headers: { Authorization: `Bearer ${await getToken()}` }
      //   }
      // )

      // Mock: simular éxito - será reemplazado cuando se integre NestJS backend
      // const response = {
      //   data: {
      //     id: payload.remoteId,
      //     ...payload
      //   }
      // }

      // Actualizar syncedAt en local
      const collection = database.collections.get(tableName)
      const record = await collection.find(recordId)
      await database.write(async () => {
        await record.update((r: any) => {
          r.syncedAt = Date.now()
        })
      })

      // Marcar como synced
      await database.write(async () => {
        await queueItem.update((item: any) => {
          item.status = 'synced'
        })
      })

      console.debug(`SyncService: UPDATE exitoso ${tableName}:${recordId}`)
    } catch (error) {
      throw error
    }
  }

  /**
   * Eliminar un record en el servidor
   */
  private async _pushDelete(
    tableName: SyncTableName,
    recordId: string,
    queueItem: any
  ): Promise<void> {
    try {
      const collection = database.collections.get(tableName)
      const record = await collection.find(recordId)
      const remoteId = (record as any).remoteId

      // Si no tiene remote_id, solo marcar como synced
      if (!remoteId) {
        await database.write(async () => {
          await queueItem.update((item: any) => {
            item.status = 'synced'
          })
        })
        console.debug(
          `SyncService: DELETE local (nunca fue creado en servidor) ${tableName}:${recordId}`
        )
        return
      }

      // TODO: Implementar cuando el backend esté listo
      // await axios.delete(
      //   `${API_BASE_URL}/${tableName}/${remoteId}`,
      //   {
      //     timeout: SYNC_TIMEOUT,
      //     headers: { Authorization: `Bearer ${await getToken()}` }
      //   }
      // )

      // Mock: simular éxito

      // Eliminar el record local
      await database.write(async () => {
        await record.destroyPermanently()
      })

      // Marcar queue item como synced
      await database.write(async () => {
        await queueItem.update((item: any) => {
          item.status = 'synced'
        })
      })

      console.debug(`SyncService: DELETE exitoso ${tableName}:${recordId}`)
    } catch (error) {
      throw error
    }
  }

  /**
   * Manejar errores de sincronización con exponential backoff
   */
  private async _handleSyncError(error: any, queueItem: any): Promise<void> {
    const attempts = queueItem.attempts + 1
    const isNetworkError = this._isNetworkError(error)
    const isAuthError = this._isAuthError(error)

    console.warn(
      `SyncService: Error sincronizando ${queueItem.tableName}:${queueItem.recordId} - Intento ${attempts}/${MAX_RETRY_ATTEMPTS}`,
      error
    )

    // Si es error de autenticación, no reintentar
    if (isAuthError) {
      console.error('SyncService: Error de autenticación (401)')
      // TODO: Trigger re-login en la app
      await database.write(async () => {
        await queueItem.update((item: any) => {
          item.status = 'failed'
          item.error = 'Authentication required'
        })
      })
      return
    }

    // Si ya llegó al máximo de intentos, marcar como fallido
    if (attempts >= MAX_RETRY_ATTEMPTS) {
      console.error(
        `SyncService: Máximo de intentos alcanzado para ${queueItem.tableName}:${queueItem.recordId}`
      )
      await database.write(async () => {
        await queueItem.update((item: any) => {
          item.status = 'failed'
          item.error = error.message || 'Unknown error'
          item.attempts = attempts
        })
      })
      return
    }

    // Reintentar con exponential backoff
    const delay = RETRY_DELAYS[attempts - 1]
    console.debug(
      `SyncService: Reintentando en ${delay}ms [${attempts}/${MAX_RETRY_ATTEMPTS}]`
    )

    await database.write(async () => {
      await queueItem.update((item: any) => {
        item.status = 'pending'
        item.attempts = attempts
        item.error = undefined
      })
    })

    // Si es error de red, esperar antes de reintentar
    if (isNetworkError) {
      await this._delay(delay)
    }
  }

  /**
   * Traer cambios del servidor
   */
  async pullFromServer(): Promise<void> {
    if (!this.isOnline) {
      console.debug('SyncService: Sin conexión, no se puede hacer pull')
      return
    }

    this.emit('status', 'syncing')

    try {
      const lastSyncTimestamp = this.lastSyncedAt || 0

      console.debug(
        `SyncService: Haciendo pull desde servidor (desde: ${new Date(lastSyncTimestamp).toISOString()})`
      )

      // TODO: Implementar cuando el backend esté listo
      // const response = await axios.post<PullResponse>(
      //   `${API_BASE_URL}/sync/pull`,
      //   { since: lastSyncTimestamp },
      //   {
      //     timeout: PULL_TIMEOUT,
      //     headers: { Authorization: `Bearer ${await getToken()}` }
      //   }
      // )

      // Mock: retornar datos vacíos
      const response = {
        data: {
          households: [],
          members: [],
          expenses: [],
          payments: [],
          timestamp: new Date().toISOString()
        }
      }

      const pullData = response.data as PullResponse

      // Procesar cambios del servidor
      await this._processPullData(pullData)

      // Actualizar último sync
      this.lastSyncedAt = Date.now()
      await AsyncStorage.setItem(SYNC_STORAGE_KEY, this.lastSyncedAt.toString())
      this.emit('lastSyncedAt', this.lastSyncedAt)

      console.debug('SyncService: Pull completado')
      this.emit('status', 'idle')
    } catch (error) {
      console.error('SyncService: Error haciendo pull', error)
      this.emit('status', 'error')
      throw error
    }
  }

  /**
   * Procesar datos traídos del servidor
   */
  private async _processPullData(pullData: PullResponse): Promise<void> {
    try {
      const tables: Array<{
        name: SyncTableName
        data: any[]
      }> = [
        { name: 'households', data: pullData.households },
        { name: 'members', data: pullData.members },
        { name: 'expenses', data: pullData.expenses },
        { name: 'payments', data: pullData.payments }
      ]

      for (const table of tables) {
        for (const serverRecord of table.data) {
          await this._mergeServerRecord(table.name, serverRecord)
        }
      }

      console.debug('SyncService: Datos del servidor procesados')
    } catch (error) {
      console.error('SyncService: Error procesando datos del servidor', error)
      throw error
    }
  }

  /**
   * Mergear un record del servidor con el local
   */
  private async _mergeServerRecord(
    tableName: SyncTableName,
    serverRecord: any
  ): Promise<void> {
    try {
      const collection = database.collections.get(tableName)
      const remoteId = serverRecord.id

      // Buscar si ya existe localmente
      const existingRecords = await collection
        .query(Q.where('remote_id', Q.eq(remoteId)))
        .fetch()

      if (existingRecords.length === 0) {
        // No existe localmente, crear
        await database.write(async () => {
          await collection.create((record: any) => {
            this._applyServerData(record, serverRecord)
          })
        })
        console.debug(`SyncService: Creado desde servidor ${tableName}:${remoteId}`)
      } else {
        // Existe localmente, resolver conflicto
        const localRecord = existingRecords[0]
        const merged = await this._handleConflict(
          tableName,
          localRecord,
          serverRecord
        )

        if (merged) {
          await database.write(async () => {
            await localRecord.update((record: any) => {
              this._applyServerData(record, serverRecord)
            })
          })
          console.debug(
            `SyncService: Actualizado desde servidor ${tableName}:${remoteId}`
          )
        }
      }
    } catch (error) {
      console.error(`SyncService: Error mergeando record`, error)
    }
  }

  /**
   * Aplicar datos del servidor a un record local
   */
  private _applyServerData(localRecord: any, serverData: any): void {
    for (const key in serverData) {
      if (key === 'id' || key === 'created_at') {
        if (key === 'id') {
          localRecord.remoteId = serverData.id
        }
        continue
      }

      localRecord[key] = serverData[key]
    }
    localRecord.syncedAt = Date.now()
  }

  /**
   * Resolver conflictos: last-write-wins basado en updated_at
   */
  private async _handleConflict(
    tableName: SyncTableName,
    localRecord: any,
    serverRecord: any
  ): Promise<boolean> {
    const localUpdatedAt = (localRecord as any).updatedAt || 0
    const serverUpdatedAt = serverRecord.updated_at || 0

    if (serverUpdatedAt > localUpdatedAt) {
      console.debug(
        `SyncService: Conflicto resuelto (server-wins) ${tableName}:${serverRecord.id}`
      )
      if (tableName === 'payments') {
        console.warn(
          `SyncService: Pago actualizado desde servidor. Cambios locales pueden haber sido sobreescritos.`
        )
        // TODO: Mostrar notificación al usuario
      }
      return true
    } else if (localUpdatedAt > serverUpdatedAt) {
      console.debug(
        `SyncService: Conflicto resuelto (local-wins) ${tableName}:${serverRecord.id}`
      )
      return false
    }

    return false
  }

  /**
   * Sincronizar si hay conexión
   */
  async syncIfOnline(): Promise<void> {
    if (!this.isOnline) {
      console.debug('SyncService: Sin conexión')
      return
    }

    if (this.isSyncing) {
      console.debug('SyncService: Sync ya en progreso')
      return
    }

    try {
      // Hacer pull primero
      await this.pullFromServer()

      // Luego hacer push
      await this.processSyncQueue()
    } catch (error) {
      console.error('SyncService: Error en syncIfOnline', error)
    }
  }

  /**
   * Iniciar sync periódico en background
   */
  private startBackgroundSync(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval)
    }

    this.syncInterval = setInterval(() => {
      if (this.isOnline && !this.isSyncing) {
        this.syncIfOnline().catch((error) => {
          console.error('SyncService: Error en background sync', error)
        })
      }
    }, SYNC_INTERVAL)

    console.debug('SyncService: Background sync iniciado')
  }

  /**
   * Detener el servicio
   */
  destroy(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval)
      this.syncInterval = null
    }

    for (const timeout of this.debounceMap.values()) {
      clearTimeout(timeout)
    }
    this.debounceMap.clear()

    console.debug('SyncService: Destruido')
  }

  // =========================================================================
  // OBSERVABLES
  // =========================================================================

  onStatusChange(callback: SyncStatusCallback): () => void {
    this.statusCallbacks.add(callback)
    return () => {
      this.statusCallbacks.delete(callback)
    }
  }

  onPendingCountChange(callback: PendingCountCallback): () => void {
    this.pendingCountCallbacks.add(callback)
    return () => {
      this.pendingCountCallbacks.delete(callback)
    }
  }

  onLastSyncedAtChange(callback: LastSyncedAtCallback): () => void {
    this.lastSyncedAtCallbacks.add(callback)
    return () => {
      this.lastSyncedAtCallbacks.delete(callback)
    }
  }

  getSyncStatus(): SyncStatusValue {
    return this.syncStatus
  }

  getPendingCount(): number {
    return this.pendingCount
  }

  getLastSyncedAt(): number | null {
    return this.lastSyncedAt
  }

  async updatePendingCount(): Promise<void> {
    try {
      const queueCollection = database.collections.get('sync_queue')
      const pendingItems = await queueCollection
        .query(Q.where('status', Q.notEq('synced')))
        .fetchCount()

      this.pendingCount = pendingItems
      this.emit('pendingCount', pendingItems)
    } catch (error) {
      console.error('SyncService: Error actualizando pending count', error)
    }
  }

  private emit(
    event: 'status' | 'pendingCount' | 'lastSyncedAt',
    value: any
  ): void {
    if (event === 'status') {
      this.syncStatus = value
      this.statusCallbacks.forEach((cb) => cb(value))
    } else if (event === 'pendingCount') {
      this.pendingCountCallbacks.forEach((cb) => cb(value))
    } else if (event === 'lastSyncedAt') {
      this.lastSyncedAtCallbacks.forEach((cb) => cb(value))
    }
  }

  // =========================================================================
  // UTILIDADES PRIVADAS
  // =========================================================================

  private _createBatches<T>(array: T[], batchSize: number): T[][] {
    const batches: T[][] = []
    for (let i = 0; i < array.length; i += batchSize) {
      batches.push(array.slice(i, i + batchSize))
    }
    return batches
  }

  private _delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms))
  }

  private _isNetworkError(error: any): boolean {
    if (!error) return false
    if (error.code === 'ECONNABORTED' || error.code === 'ENOTFOUND') {
      return true
    }
    if (error.message?.includes('Network') || error.message?.includes('timeout')) {
      return true
    }
    return !error.response
  }

  private _isAuthError(error: any): boolean {
    return error.response?.status === 401
  }
}

// ============================================================================
// EXPORT SINGLETON
// ============================================================================

export const syncService = new SyncService()