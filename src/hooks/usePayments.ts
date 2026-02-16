// src/hooks/usePayments.ts
/**
 * Hook usePayments - Usa Zustand store
 * CRUD de pagos (obligaciones entre miembros)
 */

import { useCallback, useMemo } from 'react'
import { usePaymentStore } from '@/src/store'

export function usePayments(householdId?: string | null) {
  const {
    payments,
    getPendingPayments: storeGetPendingPayments,
    getPaymentsByFromMember: storeGetPaymentsByFromMember,
    getPaymentsByToMember: storeGetPaymentsByToMember
  } = usePaymentStore()

  /**
   * Obtener pagos pendientes
   */
  const getPendingPayments = useCallback(async () => {
    if (!householdId) return []
    return storeGetPendingPayments(householdId)
  }, [householdId, storeGetPendingPayments, payments])

  /**
   * Obtener pagos realizados por un miembro
   */
  const getPaymentsByFromMember = useCallback(async (memberId: string) => {
    return storeGetPaymentsByFromMember(memberId)
  }, [storeGetPaymentsByFromMember, payments])

  /**
   * Obtener pagos adeudados a un miembro
   */
  const getPaymentsByToMember = useCallback(async (memberId: string) => {
    return storeGetPaymentsByToMember(memberId)
  }, [storeGetPaymentsByToMember, payments])

  /**
   * Pagos pendientes reactivos
   */
  const currentPendingPayments = useMemo(() => {
    if (!householdId) return []
    return storeGetPendingPayments(householdId)
  }, [householdId, payments, storeGetPendingPayments])

  return {
    getPendingPayments,
    getPaymentsByFromMember,
    getPaymentsByToMember,
    pendingPayments: currentPendingPayments,
    payments
  }
}
