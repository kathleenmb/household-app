// app/select-member.tsx
/**
 * Select Member Screen
 * Selecciona el miembro activo del household
 */

import { useHouseholdStore } from '@/src/store/householdStore'
import { useMemberStore } from '@/src/store/memberStore'
import { useRouter } from 'expo-router'
import { useCallback, useMemo } from 'react'
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native'
import { Avatar, Card, Text } from 'react-native-paper'
import { SafeAreaView } from 'react-native-safe-area-context'

export default function SelectMemberScreen() {
  const router = useRouter()
  const { currentHousehold } = useHouseholdStore()
  const { members, setCurrentMember } = useMemberStore()

  // Get members of the current household
  const householdMembers = useMemo(() => {
    if (!currentHousehold) return []
    return members.filter(m => m.householdId === currentHousehold.id)
  }, [members, currentHousehold])

  const handleSelectMember = useCallback(async (memberId: string) => {
    const member = members.find(m => m.id === memberId)
    if (member) {
      await setCurrentMember(member)
      // Small delay to ensure data is persisted
      setTimeout(() => {
        router.replace('/(tabs)')
      }, 100)
    }
  }, [members, setCurrentMember, router])

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <Text variant="headlineSmall" style={styles.title}>
          ¿Quién eres?
        </Text>
        <Text variant="bodyMedium" style={styles.subtitle}>
          Selecciona tu perfil en este household
        </Text>

        {/* Members Grid */}
        <View style={styles.membersContainer}>
          {householdMembers.map((member) => (
            <TouchableOpacity
              key={member.id}
              onPress={() => handleSelectMember(member.id)}
              activeOpacity={0.7}
            >
              <Card style={styles.memberCard}>
                <Card.Content style={styles.cardContent}>
                  <Avatar.Text
                    size={60}
                    label={member.name
                      .split(' ')
                      .map(n => n[0])
                      .join('')
                      .toUpperCase()}
                    style={styles.avatar}
                  />
                  <Text variant="titleMedium" style={styles.memberName}>
                    {member.name}
                  </Text>
                  {member.monthlyIncome > 0 && (
                    <Text variant="labelSmall" style={styles.income}>
                      Ingreso: ${member.monthlyIncome.toLocaleString()}
                    </Text>
                  )}
                </Card.Content>
              </Card>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA'
  },
  content: {
    flex: 1
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    paddingBottom: 32
  },
  title: {
    fontWeight: '600',
    marginBottom: 8,
    color: '#1B1B1F'
  },
  subtitle: {
    color: '#757575',
    marginBottom: 24
  },
  membersContainer: {
    gap: 12
  },
  memberCard: {
    backgroundColor: '#FFFFFF',
    elevation: 2,
    borderRadius: 12
  },
  cardContent: {
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 16
  },
  avatar: {
    backgroundColor: '#6200EE',
    marginBottom: 12
  },
  memberName: {
    fontWeight: '600',
    color: '#1B1B1F',
    marginBottom: 4
  },
  income: {
    color: '#757575'
  }
})
