import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'

export interface Payment {
  id: string
  householdId: string
  expenseId?: string
  fromMemberId: string
  toMemberId: string
  amount: number
  status: 'pending' | 'completed' | 'cancelled'
  description: string
  category?: string
  createdAt: number
  updatedAt: number
}

interface PaymentStore {
  payments: Payment[]

  addPayment: (
    householdId: string,
    fromMemberId: string,
    toMemberId: string,
    amount: number,
    description: string,
    category?: string,
    expenseId?: string
  ) => Payment
  updatePayment: (id: string, updates: Partial<Omit<Payment, 'id' | 'householdId' | 'createdAt'>>) => void
  deletePayment: (id: string) => void
  deletePaymentsByExpense: (expenseId: string) => void
  getPaymentsByHousehold: (householdId: string) => Payment[]
  getPaymentById: (id: string) => Payment | undefined
  getPendingPayments: (householdId: string) => Payment[]
  getPaymentsByFromMember: (fromMemberId: string) => Payment[]
  getPaymentsByToMember: (toMemberId: string) => Payment[]
  markPaymentAsCompleted: (id: string) => void
  reset: () => void
}

export const usePaymentStore = create<PaymentStore>()(
  persist(
    (set, get) => ({
      payments: [],

      addPayment: (householdId, fromMemberId, toMemberId, amount, description, category?, expenseId?) => {
        const newPayment: Payment = {
          id: `payment_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          householdId,
          expenseId,
          fromMemberId,
          toMemberId,
          amount,
          status: 'pending',
          description,
          category: category || '',
          createdAt: Date.now(),
          updatedAt: Date.now()
        }
        set((state) => ({
          payments: [...state.payments, newPayment]
        }))
        return newPayment
      },

      updatePayment: (id, updates) => {
        set((state) => ({
          payments: state.payments.map((p) =>
            p.id === id
              ? { ...p, ...updates, updatedAt: Date.now() }
              : p
          )
        }))
      },

      deletePayment: (id) => {
        set((state) => ({
          payments: state.payments.filter((p) => p.id !== id)
        }))
      },

      deletePaymentsByExpense: (expenseId) => {
        set((state) => ({
          payments: state.payments.filter((p) => p.expenseId !== expenseId)
        }))
      },

      getPaymentsByHousehold: (householdId) => {
        return get().payments.filter((p) => p.householdId === householdId)
      },

      getPaymentById: (id) => {
        return get().payments.find((p) => p.id === id)
      },

      getPendingPayments: (householdId) => {
        return get()
          .payments.filter((p) => p.householdId === householdId && p.status === 'pending')
      },

      getPaymentsByFromMember: (fromMemberId) => {
        return get().payments.filter((p) => p.fromMemberId === fromMemberId)
      },

      getPaymentsByToMember: (toMemberId) => {
        return get().payments.filter((p) => p.toMemberId === toMemberId)
      },

      markPaymentAsCompleted: (id) => {
        get().updatePayment(id, { status: 'completed' })
      },

      reset: () => {
        set({ payments: [] })
      }
    }),
    {
      name: 'payment-storage',
      storage: createJSONStorage(() => AsyncStorage),
      onRehydrateStorage: () => (state) => {
        // Migrar datos antiguos que no tengan category
        if (state) {
          state.payments = state.payments.map((payment: any) => ({
            ...payment,
            category: payment.category || ''
          }))
        }
      }
    }
  )
)
