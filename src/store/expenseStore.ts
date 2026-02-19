import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'

export interface Expense {
  id: string
  householdId: string
  category: string
  amount: number
  description: string
  paidById: string
  date: number
  status: 'registered'
  distributionModel?: 'equal' | 'proportional' | 'mixed'
  receiptUri?: string
  createdAt: number
  updatedAt: number
}

interface ExpenseStore {
  expenses: Expense[]

  addExpense: (
    householdId: string,
    category: string,
    amount: number,
    description: string,
    paidById: string,
    date: number,
    distributionModel?: 'equal' | 'proportional' | 'mixed',
    receiptUri?: string
  ) => Expense
  updateExpense: (id: string, updates: Partial<Omit<Expense, 'id' | 'householdId' | 'createdAt'>>) => void
  deleteExpense: (id: string) => void
  getExpensesByHousehold: (householdId: string) => Expense[]
  getExpenseById: (id: string) => Expense | undefined
  getRecentExpenses: (householdId: string, limit: number) => Expense[]
  reset: () => void
}

export const useExpenseStore = create<ExpenseStore>()(
  persist(
    (set, get) => ({
      expenses: [],

      addExpense: (householdId, category, amount, description, paidById, date, distributionModel = 'equal', receiptUri) => {
        const newExpense: Expense = {
          id: `expense_${Date.now()}`,
          householdId,
          category,
          amount,
          description,
          paidById,
          date,
          status: 'registered',
          distributionModel,
          receiptUri,
          createdAt: Date.now(),
          updatedAt: Date.now()
        }
        set((state) => ({
          expenses: [...state.expenses, newExpense]
        }))
        return newExpense
      },

      updateExpense: (id, updates) => {
        set((state) => ({
          expenses: state.expenses.map((e) =>
            e.id === id
              ? { ...e, ...updates, updatedAt: Date.now() }
              : e
          )
        }))
      },

      deleteExpense: (id) => {
        set((state) => ({
          expenses: state.expenses.filter((e) => e.id !== id)
        }))
      },

      getExpensesByHousehold: (householdId) => {
        return get().expenses.filter((e) => e.householdId === householdId)
      },

      getExpenseById: (id) => {
        return get().expenses.find((e) => e.id === id)
      },

      getRecentExpenses: (householdId, limit) => {
        return get()
          .expenses.filter((e) => e.householdId === householdId)
          .sort((a, b) => b.date - a.date)
          .slice(0, limit)
      },

      reset: () => {
        set({ expenses: [] })
      }
    }),
    {
      name: 'expense-storage',
      storage: createJSONStorage(() => AsyncStorage)
    }
  )
)
