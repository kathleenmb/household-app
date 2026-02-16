// src/hooks/useMembers.ts
/**
 * Hook useMembers - Usa Zustand store
 * CRUD de miembros del household
 */

import { useCallback, useMemo } from 'react'
import { useMemberStore } from '@/src/store'

export function useMembers(householdId: string | null) {
  const {
    members,
    addMember: storeAddMember,
    updateMember: storeUpdateMember,
    deleteMember: storeDeleteMember,
    getMembersByHousehold
  } = useMemberStore()

  /**
   * Obtener todos los miembros del household
   */
  const getMembers = useCallback(async () => {
    if (!householdId) return []
    return getMembersByHousehold(householdId)
  }, [householdId, getMembersByHousehold])

  /**
   * Miembros reactivos (para UI)
   */
  const currentMembers = useMemo(() => {
    if (!householdId) return []
    return getMembersByHousehold(householdId)
  }, [householdId, members, getMembersByHousehold])

  /**
   * Crear un nuevo miembro
   */
  const createMember = useCallback(
    async (input: { name: string; monthlyIncome?: number; role?: string; householdId?: string }) => {
      const targetHouseholdId = input.householdId || householdId
      if (!targetHouseholdId) return null
      const member = storeAddMember(
        targetHouseholdId,
        input.name,
        input.monthlyIncome || 0,
        (input.role as any) || 'member'
      )
      return member
    },
    [householdId, storeAddMember]
  )

  /**
   * Actualizar un miembro
   */
  const updateMember = useCallback(
    async (memberId: string, input: { name?: string; monthlyIncome?: number; role?: 'admin' | 'member' }) => {
      storeUpdateMember(memberId, input as any)
      return true
    },
    [storeUpdateMember]
  )

  /**
   * Eliminar un miembro
   */
  const deleteMember = useCallback(
    async (memberId: string) => {
      storeDeleteMember(memberId)
      return true
    },
    [storeDeleteMember]
  )

  return {
    getMembers,
    createMember,
    updateMember,
    deleteMember,
    members: currentMembers,
  }
}
