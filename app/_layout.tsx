// app/_layout.tsx
import { Stack, useRouter, useFocusEffect } from 'expo-router'
import { PaperProvider } from 'react-native-paper'
import { useCallback } from 'react'
import { useMemberStore } from '@/src/store/memberStore'
import { useHouseholdStore } from '@/src/store/householdStore'

function RootLayoutContent() {
  const router = useRouter()
  const { currentHousehold } = useHouseholdStore()
  const { currentMember } = useMemberStore()

  // Check navigation on screen focus
  useFocusEffect(
    useCallback(() => {
      if (currentHousehold && !currentMember) {
        // Navigate after a small delay to ensure router is ready
        const timer = setTimeout(() => {
          router.replace('/select-member')
        }, 0)
        return () => clearTimeout(timer)
      }
    }, [currentHousehold, currentMember, router])
  )

  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="onboarding" options={{ headerShown: false }} />
      <Stack.Screen name="select-member" options={{ headerShown: false }} />
      <Stack.Screen name="add-expense" options={{ headerShown: false, presentation: 'modal' }} />
      <Stack.Screen name="create-household" options={{ headerShown: false, presentation: 'modal' }} />
      <Stack.Screen name="edit-member" options={{ headerShown: false, presentation: 'modal' }} />
      <Stack.Screen name="expense-detail" options={{ headerShown: false, presentation: 'modal' }} />
      <Stack.Screen name="settings" options={{ headerShown: false, presentation: 'modal' }} />
      <Stack.Screen name="payments" options={{ headerShown: false, presentation: 'modal' }} />
    </Stack>
  )
}

export default function RootLayout() {
  return (
    <PaperProvider>
      <RootLayoutContent />
    </PaperProvider>
  )
}