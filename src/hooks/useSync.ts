// src/hooks/useSync.ts
/**
 * Hook useSync
 * Expone el estado y funciones de sincronización a la UI
 * Permite que los componentes se suscriban a cambios de sync status
 */

import { useEffect, useState, useCallback } from 'react'
import { database } from '@/src/database'
import { syncService } from '@/src/database/sync'
import { Q } from '@nozbe/watermelondb'
import { SyncQueue } from '@/src/database/models'

export type SyncStatusValue = 'idle' | 'syncing' | 'error'

export interface UseSyncResult {
  // Estado observable
  syncStatus: SyncStatusValue
  pendingCount: number
  lastSyncedAt: number | null

  // Funciones
  manualSync: () => Promise<void>
  retryFailed: () => Promise<void>
  syncDetails: () => Promise<{
    pending: number
    syncing: number
    failed: number
    synced: number
  }>
}

/**
 * Hook para acceder al estado de sincronización
 *
 * @returns Objeto con estado de sync y funciones
 */
export function useSync(): UseSyncResult {
  const [syncStatus, setSyncStatus] = useState<SyncStatusValue>('idle')
  const [pendingCount, setPendingCount] = useState(0)
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null)

  // Suscribirse a cambios de sync
  useEffect(() => {
    console.debug('useSync: Suscribiéndose a cambios de sync')

    // Suscribirse a cada observable del sync service
    const unsubStatus = syncService.onStatusChange((status) => {
      console.debug('useSync: Sync status cambió:', status)
      setSyncStatus(status)
    })

    const unsubPending = syncService.onPendingCountChange((count) => {
      console.debug('useSync: Pending count cambió:', count)
      setPendingCount(count)
    })

    const unsubLastSynced = syncService.onLastSyncedAtChange((timestamp) => {
      console.debug('useSync: Last synced cambió:', timestamp)
      setLastSyncedAt(timestamp)
    })

    // Cargar valores iniciales
    setSyncStatus(syncService.getSyncStatus())
    setPendingCount(syncService.getPendingCount())
    setLastSyncedAt(syncService.getLastSyncedAt())

    // Cleanup
    return () => {
      unsubStatus()
      unsubPending()
      unsubLastSynced()
    }
  }, [])

  /**
   * Trigger de sincronización manual (para pull-to-refresh)
   */
  const manualSync = useCallback(async (): Promise<void> => {
    try {
      console.debug('useSync: Iniciando sync manual')
      await syncService.syncIfOnline()
      console.debug('useSync: Sync manual completado')
    } catch (error) {
      console.error('useSync: Error en sync manual', error)
      throw error
    }
  }, [])

  /**
   * Reintentar los items marcados como 'failed'
   * Limpia el error y los marca como 'pending' nuevamente
   */
  const retryFailed = useCallback(async (): Promise<void> => {
    try {
      console.debug('useSync: Reintentando items fallidos')

      const queueCollection = database.collections.get<SyncQueue>('sync_queue')
      const failedItems = await queueCollection
        .query(Q.where('status', Q.eq('failed')))
        .fetch()

      if (failedItems.length === 0) {
        console.debug('useSync: No hay items fallidos para reintentar')
        return
      }

      // Marcar todos como 'pending' nuevamente
      await database.write(async () => {
        for (const item of failedItems) {
          await item.update((record: any) => {
            record.status = 'pending'
            record.error = undefined
            record.attempts = 0
          })
        }
      })

      console.debug(`useSync: ${failedItems.length} items marcados para reintentar`)

      // Actualizar conteo de pendientes
      await syncService.updatePendingCount()

      // Iniciar sync inmediatamente
      await syncService.syncIfOnline()
    } catch (error) {
      console.error('useSync: Error reintentando items fallidos', error)
      throw error
    }
  }, [])

  /**
   * Obtener detalles de los estados de los items en queue
   */
  const syncDetails = useCallback(
    async (): Promise<{
      pending: number
      syncing: number
      failed: number
      synced: number
    }> => {
      try {
        const queueCollection = database.collections.get<SyncQueue>('sync_queue')

        const pending = await queueCollection
          .query(Q.where('status', Q.eq('pending')))
          .fetchCount()

        const syncing = await queueCollection
          .query(Q.where('status', Q.eq('syncing')))
          .fetchCount()

        const failed = await queueCollection
          .query(Q.where('status', Q.eq('failed')))
          .fetchCount()

        const synced = await queueCollection
          .query(Q.where('status', Q.eq('synced')))
          .fetchCount()

        return { pending, syncing, failed, synced }
      } catch (error) {
        console.error('useSync: Error obteniendo detalles de sync', error)
        return { pending: 0, syncing: 0, failed: 0, synced: 0 }
      }
    },
    []
  )

  return {
    syncStatus,
    pendingCount,
    lastSyncedAt,
    manualSync,
    retryFailed,
    syncDetails
  }
}
