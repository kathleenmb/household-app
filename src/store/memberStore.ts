import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'

export interface Member {
  id: string
  householdId: string
  name: string
  monthlyIncome: number
  role: 'admin' | 'member'
  createdAt: number
  updatedAt: number
}

interface MemberStore {
  members: Member[]

  addMember: (householdId: string, name: string, monthlyIncome: number, role?: 'admin' | 'member') => Member
  updateMember: (id: string, updates: Partial<Omit<Member, 'id' | 'householdId' | 'createdAt'>>) => void
  deleteMember: (id: string) => void
  getMembersByHousehold: (householdId: string) => Member[]
  getMemberById: (id: string) => Member | undefined
}

export const useMemberStore = create<MemberStore>()(
  persist(
    (set, get) => ({
      members: [],

      addMember: (householdId, name, monthlyIncome, role = 'member') => {
        const newMember: Member = {
          id: `member_${Date.now()}`,
          householdId,
          name,
          monthlyIncome,
          role,
          createdAt: Date.now(),
          updatedAt: Date.now()
        }
        set((state) => ({
          members: [...state.members, newMember]
        }))
        return newMember
      },

      updateMember: (id, updates) => {
        set((state) => ({
          members: state.members.map((m) =>
            m.id === id
              ? { ...m, ...updates, updatedAt: Date.now() }
              : m
          )
        }))
      },

      deleteMember: (id) => {
        set((state) => ({
          members: state.members.filter((m) => m.id !== id)
        }))
      },

      getMembersByHousehold: (householdId) => {
        return get().members.filter((m) => m.householdId === householdId)
      },

      getMemberById: (id) => {
        return get().members.find((m) => m.id === id)
      }
    }),
    {
      name: 'member-storage',
      storage: createJSONStorage(() => AsyncStorage)
    }
  )
)
