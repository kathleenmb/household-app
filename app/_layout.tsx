// app/_layout.tsx
import { Stack } from 'expo-router'
import { PaperProvider } from 'react-native-paper'

export default function RootLayout() {
  return (
    <PaperProvider>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        <Stack.Screen name="add-expense" options={{ headerShown: false, presentation: 'modal' }} />
        <Stack.Screen name="create-household" options={{ headerShown: false, presentation: 'modal' }} />
        <Stack.Screen name="edit-member" options={{ headerShown: false, presentation: 'modal' }} />
        <Stack.Screen name="expense-detail" options={{ headerShown: false, presentation: 'modal' }} />
        <Stack.Screen name="settings" options={{ headerShown: false, presentation: 'modal' }} />
        <Stack.Screen name="payments" options={{ headerShown: false, presentation: 'modal' }} />
      </Stack>
    </PaperProvider>
  )
}