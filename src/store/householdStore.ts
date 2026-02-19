import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'

export interface Household {
  id: string
  name: string
  description?: string
  currency: string
  distributionModel: 'equal' | 'proportional' | 'mixed'
  createdAt: number
  updatedAt: number
}

interface HouseholdStore {
  currentHousehold: Household | null
  households: Household[]

  setCurrentHousehold: (household: Household | null) => void
  createHousehold: (name: string, distributionModel?: 'equal' | 'proportional' | 'mixed', description?: string, currency?: string) => Household
  updateHousehold: (id: string, updates: Partial<Omit<Household, 'id' | 'createdAt'>>) => void
  deleteHousehold: (id: string) => void
  getAllHouseholds: () => Household[]
  reset: () => void
}

export const useHouseholdStore = create<HouseholdStore>()(
  persist(
    (set, get) => ({
      currentHousehold: null,
      households: [],

      setCurrentHousehold: (household) => {
        set({ currentHousehold: household })
      },

      createHousehold: (name, distributionModel = 'equal', description = '', currency = 'USD') => {
        const newHousehold: Household = {
          id: `household_${Date.now()}`,
          name,
          description,
          currency,
          distributionModel,
          createdAt: Date.now(),
          updatedAt: Date.now()
        }
        set((state) => ({
          households: [...state.households, newHousehold],
          currentHousehold: newHousehold
        }))
        return newHousehold
      },

      updateHousehold: (id, updates) => {
        set((state) => ({
          households: state.households.map((h) =>
            h.id === id
              ? { ...h, ...updates, updatedAt: Date.now() }
              : h
          ),
          currentHousehold:
            state.currentHousehold?.id === id
              ? { ...state.currentHousehold, ...updates, updatedAt: Date.now() }
              : state.currentHousehold
        }))
      },

      deleteHousehold: (id) => {
        set((state) => ({
          households: state.households.filter((h) => h.id !== id),
          currentHousehold:
            state.currentHousehold?.id === id ? null : state.currentHousehold
        }))
      },

      getAllHouseholds: () => get().households,

      reset: () => {
        set({ currentHousehold: null, households: [] })
      }
    }),
    {
      name: 'household-storage',
      storage: createJSONStorage(() => AsyncStorage)
    }
  )
)
