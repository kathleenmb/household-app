// src/hooks/useExpenses.ts
/**
 * Hook useExpenses - Usa Zustand store
 * CRUD de gastos
 */

import { useCallback, useMemo } from 'react'
import { useExpenseStore, useHouseholdStore, useMemberStore, usePaymentStore } from '@/src/store'
import { distributeExpense } from '@/src/utils/expenseDistribution'

export function useExpenses(householdId: string | null) {
  const {
    expenses,
    addExpense: storeAddExpense,
    updateExpense: storeUpdateExpense,
    deleteExpense: storeDeleteExpense,
    getExpensesByHousehold,
    getRecentExpenses: storeGetRecentExpenses
  } = useExpenseStore()

  const { currentHousehold } = useHouseholdStore()
  const { getMembersByHousehold } = useMemberStore()
  const { addPayment, deletePaymentsByExpense } = usePaymentStore()

  /**
   * Obtener todos los gastos del household
   */
  const getExpenses = useCallback(async () => {
    if (!householdId) return []
    return getExpensesByHousehold(householdId).sort((a, b) => b.date - a.date)
  }, [householdId, getExpensesByHousehold])

  /**
   * Gastos reactivos (para UI)
   */
  const currentExpenses = useMemo(() => {
    if (!householdId) return []
    return getExpensesByHousehold(householdId).sort((a, b) => b.date - a.date)
  }, [householdId, expenses, getExpensesByHousehold])

  /**
   * Obtener gastos recientes
   */
  const getRecentExpenses = useCallback(
    async (limit: number = 10) => {
      if (!householdId) return []
      return storeGetRecentExpenses(householdId, limit)
    },
    [householdId, storeGetRecentExpenses]
  )

  /**
   * Crear un nuevo gasto
   */
  const createExpense = useCallback(
    async (input: {
      category: string
      amount: number
      description: string
      paidById: string
      date?: number
      memberIds?: string[]
    }) => {
      if (!householdId || !currentHousehold) return null

      // Usar el modelo de distribución del household actual
      const distributionModel = currentHousehold.distributionModel || 'equal'

      const expense = storeAddExpense(
        householdId,
        input.category,
        input.amount,
        input.description,
        input.paidById,
        input.date || Date.now(),
        distributionModel
      )

      // Crear pagos según el modelo de distribución del household
      if (input.memberIds && input.memberIds.length > 0) {
        const members = getMembersByHousehold(householdId)

        // Filtrar solo los miembros participantes
        const participatingMembers = members.filter(m => input.memberIds!.includes(m.id))

        if (participatingMembers.length > 0) {
          // Calcular distribución según el modelo
          const distribution = distributeExpense(distributionModel, input.amount, participatingMembers)

          // Crear pagos para cada miembro
          for (const item of distribution) {
            if (item.memberId !== input.paidById && item.share > 0) {
              addPayment(
                householdId,
                item.memberId,
                input.paidById,
                item.share,
                input.description,
                input.category,
                expense.id
              )
            }
          }
        }
      }

      return expense
    },
    [householdId, currentHousehold, storeAddExpense, addPayment, getMembersByHousehold]
  )

  /**
   * Actualizar un gasto
   */
  const updateExpense = useCallback(
    async (expenseId: string, input: Partial<any>) => {
      storeUpdateExpense(expenseId, input)
      return true
    },
    [storeUpdateExpense]
  )

  /**
   * Eliminar un gasto
   */
  const deleteExpense = useCallback(
    async (expenseId: string) => {
      // Eliminar el gasto
      storeDeleteExpense(expenseId)
      // Eliminar los pagos asociados
      deletePaymentsByExpense(expenseId)
      return true
    },
    [storeDeleteExpense, deletePaymentsByExpense]
  )

  /**
   * Obtener total de gastos
   */
  const getTotalExpenses = useCallback(
    async (startDate?: number, endDate?: number) => {
      const all = await getExpenses()
      return all
        .filter((e) => {
          if (startDate && e.date < startDate) return false
          if (endDate && e.date > endDate) return false
          return true
        })
        .reduce((sum, e) => sum + e.amount, 0)
    },
    [getExpenses]
  )

  return {
    getExpenses,
    getRecentExpenses,
    createExpense,
    updateExpense,
    deleteExpense,
    getTotalExpenses,
    expenses: currentExpenses,
  }
}
