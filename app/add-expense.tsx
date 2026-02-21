// app/add-expense.tsx
/**
 * Add/Edit Expense Screen
 * Modal para crear o editar un gasto
 */

import { useCallback, useMemo, useState } from 'react'
import { View, StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Text } from 'react-native-paper'
import { useRouter, useLocalSearchParams } from 'expo-router'
import { useHousehold } from '@/src/hooks/useHousehold'
import { useMembers } from '@/src/hooks/useMembers'
import { useExpenses } from '@/src/hooks/useExpenses'
import { usePaymentStore } from '@/src/store'
import { ExpenseForm } from '@/src/components'

export default function AddExpenseScreen() {
  const router = useRouter()
  const { expenseId } = useLocalSearchParams<{ expenseId?: string }>()
  const { currentHousehold } = useHousehold()
  const { members } = useMembers(currentHousehold?.id ?? null)
  const { createExpense, updateExpense, expenses } = useExpenses(currentHousehold?.id ?? null)
  const { payments } = usePaymentStore()

  const [isLoading, setIsLoading] = useState(false)

  // Find expense if editing
  const expense = expenseId
    ? expenses?.find((e) => e.id === expenseId)
    : undefined

  // Get member IDs participating in this expense (from associated payments)
  const expenseParticipantIds = useMemo(() => {
    if (!expenseId) return undefined

    const expensePayments = payments.filter(p => p.expenseId === expenseId)
    const participantIds = new Set<string>()

    // Add all members involved in payments (both payers and receivers)
    expensePayments.forEach(p => {
      participantIds.add(p.fromMemberId)
      participantIds.add(p.toMemberId)
    })

    // If we have the original paidById, add it too
    if (expense?.paidById) {
      participantIds.add(expense.paidById)
    }

    return participantIds.size > 0 ? Array.from(participantIds) : undefined
  }, [expenseId, payments, expense?.paidById])

  const handleSubmit = useCallback(
    async (data: any) => {
      if (!currentHousehold) return

      setIsLoading(true)
      try {
        if (expenseId && expense) {
          // Update existing expense (pass memberIds to recalculate payments)
          await updateExpense(expenseId, {
            category: data.category,
            amount: data.amount,
            description: data.description || '',
            paidById: data.paidById,
            date: data.date,
            memberIds: data.memberIds
          })
        } else {
          // Create new expense
          await createExpense({
            householdId: currentHousehold.id,
            category: data.category,
            amount: data.amount,
            description: data.description || '',
            paidById: data.paidById,
            date: data.date,
            memberIds: data.memberIds
          } as any)
        }

        // Navigate back
        router.back()
      } catch (error) {
        console.error('Error saving expense:', error)
        // Error handling is done in the hooks
      } finally {
        setIsLoading(false)
      }
    },
    [expenseId, expense, currentHousehold, createExpense, updateExpense, router]
  )

  const handleCancel = useCallback(() => {
    router.back()
  }, [router])

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {members && members.length > 0 ? (
          <ExpenseForm
            expense={expense as any}
            members={members as any}
            participantIds={expenseParticipantIds}
            onSubmit={handleSubmit}
            onCancel={handleCancel}
            isLoading={isLoading}
          />
        ) : (
          <View style={styles.noMembersContainer}>
            <Text variant="bodyMedium" style={styles.noMembersText}>
              No hay miembros en el household. Añade miembros primero.
            </Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF'
  },
  content: {
    flex: 1
  },
  noMembersContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24
  },
  noMembersText: {
    textAlign: 'center',
    color: '#757575'
  }
})
