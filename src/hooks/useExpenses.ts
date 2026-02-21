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
    getExpenseById: storeGetExpenseById,
    getRecentExpenses: storeGetRecentExpenses
  } = useExpenseStore()

  const { currentHousehold } = useHouseholdStore()
  const { getMembersByHousehold } = useMemberStore()
  const { addPayment, deletePaymentsByExpense, payments } = usePaymentStore()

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
   * Si se cambian los datos del gasto, recalcula los pagos asociados
   */
  const updateExpense = useCallback(
    async (expenseId: string, input: Partial<any>) => {
      const expense = storeGetExpenseById(expenseId)
      if (!expense) return false

      // Obtener el modelo de distribución del household
      const distributionModel = currentHousehold?.distributionModel || 'equal'

      // Actualizar el gasto
      storeUpdateExpense(expenseId, input)

      // Recalcular pagos si cambió cantidad, quién pagó, o los participantes
      if (input.amount !== undefined || input.paidById !== undefined || input.memberIds !== undefined) {
        const updatedExpense = {
          ...expense,
          ...input
        }

        // Determinar qué miembros participan
        let memberIdsToUse: string[] = []

        if (input.memberIds !== undefined) {
          // Si se proporcionan memberIds, usarlos explícitamente
          memberIdsToUse = input.memberIds
        } else {
          // Si NO se proporcionan, recuperar los participantes actuales de los pagos existentes
          const currentPayments = payments.filter(p => p.expenseId === expenseId)
          const participantSet = new Set<string>()

          currentPayments.forEach(p => {
            participantSet.add(p.fromMemberId)
            participantSet.add(p.toMemberId)
          })

          // Agregar al que pagó si no está en los pagos
          if (updatedExpense.paidById) {
            participantSet.add(updatedExpense.paidById)
          }

          memberIdsToUse = Array.from(participantSet)
        }

        // Solo recrear pagos si hay cambios significativos
        if ((input.amount !== undefined || input.paidById !== undefined) || input.memberIds !== undefined) {
          // 1. Eliminar pagos viejos
          deletePaymentsByExpense(expenseId)

          // 2. Crear nuevos pagos
          if (memberIdsToUse.length > 0 && householdId) {
            const members = getMembersByHousehold(householdId)
            const participatingMembers = members.filter(m => memberIdsToUse.includes(m.id))

            if (participatingMembers.length > 0) {
              const distribution = distributeExpense(distributionModel, updatedExpense.amount, participatingMembers)

              for (const item of distribution) {
                if (item.memberId !== updatedExpense.paidById && item.share > 0) {
                  addPayment(
                    householdId,
                    item.memberId,
                    updatedExpense.paidById,
                    item.share,
                    updatedExpense.description,
                    updatedExpense.category,
                    expenseId
                  )
                }
              }
            }
          }
        }
      }

      return true
    },
    [storeUpdateExpense, storeGetExpenseById, deletePaymentsByExpense, addPayment, getMembersByHousehold, householdId, currentHousehold, payments, distributeExpense]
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
