// app/_layout.tsx
import { Stack, useRouter, useRootNavigationState } from 'expo-router'
import { PaperProvider } from 'react-native-paper'
import { useEffect, useRef } from 'react'
import { useMemberStore } from '@/src/store/memberStore'
import { useHouseholdStore } from '@/src/store/householdStore'

function RootLayoutContent() {
  const router = useRouter()
  const navigationState = useRootNavigationState()
  const { currentHousehold } = useHouseholdStore()
  const { currentMember } = useMemberStore()
  const navigationChecked = useRef(false)

  // Navigate to select-member only once when condition is met
  useEffect(() => {
    if (!navigationState?.key) return

    // Only navigate once and if we're not already on select-member
    if (currentHousehold && !currentMember && !navigationChecked.current) {
      navigationChecked.current = true
      const timer = setTimeout(() => {
        router.replace('/select-member')
      }, 100)
      return () => clearTimeout(timer)
    }

    // Reset flag if currentMember is set (user selected a member)
    if (currentMember && navigationChecked.current) {
      navigationChecked.current = false
    }
  }, [currentHousehold, currentMember, navigationState?.key, router])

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