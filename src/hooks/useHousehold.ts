// src/hooks/useHousehold.ts
/**
 * Hook useHousehold - Usa Zustand store
 * Gestiona el household actual
 */

import { useCallback } from 'react'
import { useHouseholdStore } from '@/src/store'

export function useHousehold() {
  const {
    currentHousehold,
    households,
    setCurrentHousehold,
    createHousehold: storeCreateHousehold,
    getAllHouseholds
  } = useHouseholdStore()

  /**
   * Obtener el household actual
   */
  const getCurrentHousehold = useCallback(async () => {
    return currentHousehold
  }, [currentHousehold])

  /**
   * Crear un nuevo household
   */
  const createHousehold = useCallback(
    async (input: { name: string; distributionModel?: 'equal' | 'proportional' | 'mixed' }) => {
      const household = storeCreateHousehold(
        input.name,
        input.distributionModel || 'equal',
        '',
        'USD'
      )
      return household
    },
    [storeCreateHousehold]
  )

  return {
    getCurrentHousehold,
    createHousehold,
    currentHousehold,
    households,
    setCurrentHousehold,
    getAllHouseholds
  }
}
