// src/hooks/useHouseholdData.ts
/**
 * Hook useHouseholdData - Wrapper that manages state for screens
 * Combines useHousehold, useMembers, useExpenses, usePayments with proper state management
 */

import { useEffect, useState } from 'react'
import { useHousehold } from './useHousehold'
import { useMembers } from './useMembers'
import { useExpenses } from './useExpenses'
import { usePayments } from './usePayments'
import { Household, Member, Expense, Payment } from '@/src/database/models'

interface UseHouseholdDataResult {
  currentHousehold: Household | null
  members: Member[]
  expenses: Expense[]
  recentExpenses: Expense[]
  allPayments: Payment[]
  pendingPayments: Payment[]
  loading: boolean
  error: string | null
}

export function useHouseholdData(): UseHouseholdDataResult {
  const { getCurrentHousehold } = useHousehold()
  const { getMembers } = useMembers(null)
  const { getExpenses, getRecentExpenses } = useExpenses(null)
  const { getPayments, getPendingPayments } = usePayments()

  const [currentHousehold, setCurrentHousehold] = useState<Household | null>(null)
  const [members, setMembers] = useState<Member[]>([])
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [recentExpenses, setRecentExpenses] = useState<Expense[]>([])
  const [allPayments, setAllPayments] = useState<Payment[]>([])
  const [pendingPayments, setPendingPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Load current household
  useEffect(() => {
    let isMounted = true

    const loadHousehold = async () => {
      try {
        setLoading(true)
        const household = await getCurrentHousehold()
        if (isMounted) {
          setCurrentHousehold(household)
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : 'Unknown error')
        }
      }
    }

    loadHousehold()
    return () => {
      isMounted = false
    }
  }, [getCurrentHousehold])

  // Load members when household changes
  useEffect(() => {
    let isMounted = true

    const loadMembers = async () => {
      if (!currentHousehold) {
        setMembers([])
        return
      }

      try {
        const membersList = await getMembers()
        if (isMounted) {
          setMembers(membersList)
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : 'Unknown error')
        }
      }
    }

    loadMembers()
    return () => {
      isMounted = false
    }
  }, [currentHousehold?.id, getMembers])

  // Load expenses when household changes
  useEffect(() => {
    let isMounted = true

    const loadExpenses = async () => {
      if (!currentHousehold) {
        setExpenses([])
        setRecentExpenses([])
        return
      }

      try {
        const [allExpenses, recent] = await Promise.all([
          getExpenses(),
          getRecentExpenses(10)
        ])
        if (isMounted) {
          setExpenses(allExpenses)
          setRecentExpenses(recent)
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : 'Unknown error')
        }
      }
    }

    loadExpenses()
    return () => {
      isMounted = false
    }
  }, [currentHousehold?.id, getExpenses, getRecentExpenses])

  // Load payments
  useEffect(() => {
    let isMounted = true

    const loadPayments = async () => {
      try {
        const [payments, pending] = await Promise.all([
          getPayments(),
          getPendingPayments()
        ])
        if (isMounted) {
          setAllPayments(payments)
          setPendingPayments(pending)
          setLoading(false)
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : 'Unknown error')
          setLoading(false)
        }
      }
    }

    loadPayments()
    return () => {
      isMounted = false
    }
  }, [getPayments, getPendingPayments])

  return {
    currentHousehold,
    members,
    expenses,
    recentExpenses,
    allPayments,
    pendingPayments,
    loading,
    error
  }
}
