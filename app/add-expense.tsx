// app/add-expense.tsx
/**
 * Add/Edit Expense Screen
 * Modal para crear o editar un gasto
 */

import { useCallback, useState } from 'react'
import { View, StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Text } from 'react-native-paper'
import { useRouter, useLocalSearchParams } from 'expo-router'
import { useHousehold } from '@/src/hooks/useHousehold'
import { useMembers } from '@/src/hooks/useMembers'
import { useExpenses } from '@/src/hooks/useExpenses'
import { ExpenseForm } from '@/src/components'

export default function AddExpenseScreen() {
  const router = useRouter()
  const { expenseId } = useLocalSearchParams<{ expenseId?: string }>()
  const { currentHousehold } = useHousehold()
  const { members } = useMembers(currentHousehold?.id ?? null)
  const { createExpense, updateExpense, expenses } = useExpenses(currentHousehold?.id ?? null)

  const [isLoading, setIsLoading] = useState(false)

  // Find expense if editing
  const expense = expenseId
    ? expenses?.find((e) => e.id === expenseId)
    : undefined

  const handleSubmit = useCallback(
    async (data: any) => {
      if (!currentHousehold) return

      setIsLoading(true)
      try {
        if (expenseId && expense) {
          // Update existing expense
          await updateExpense(expenseId, {
            category: data.category,
            amount: data.amount,
            description: data.description || '',
            paidById: data.paidById,
            date: data.date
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
