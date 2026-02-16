// app/edit-member.tsx
/**
 * Edit Member Screen
 * Formulario para editar información de un miembro
 */

import { useCallback, useState, useMemo } from 'react'
import { View, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Text, TextInput, Button, Card, Menu } from 'react-native-paper'
import { useRouter, useLocalSearchParams } from 'expo-router'
import { useHousehold } from '@/src/hooks/useHousehold'
import { useMembers } from '@/src/hooks/useMembers'

export default function EditMemberScreen() {
  const router = useRouter()
  const { memberId } = useLocalSearchParams<{ memberId?: string }>()
  const { currentHousehold } = useHousehold()
  const { members, updateMember } = useMembers(currentHousehold?.id ?? null)

  // Find the member to edit
  const member = useMemo(() => members?.find((m) => m.id === memberId), [members, memberId])

  const [name, setName] = useState(member?.name || '')
  const [income, setIncome] = useState(member?.monthlyIncome?.toString() || '')
  const [role, setRole] = useState<'admin' | 'member'>(member?.role || 'member')
  const [isLoading, setIsLoading] = useState(false)
  const [roleMenuVisible, setRoleMenuVisible] = useState(false)

  const handleSave = useCallback(async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'El nombre es requerido')
      return
    }

    setIsLoading(true)
    try {
      if (!memberId) {
        Alert.alert('Error', 'ID de miembro no válido')
        return
      }
      await updateMember(memberId, {
        name,
        monthlyIncome: income ? parseFloat(income) : undefined,
        role
      })

      Alert.alert('Éxito', 'Los cambios han sido guardados')
      router.back()
    } catch (error) {
      Alert.alert('Error', 'No se pudo guardar los cambios')
      console.error('Error updating member:', error)
    } finally {
      setIsLoading(false)
    }
  }, [memberId, name, income, role, updateMember, router])

  const handleCancel = useCallback(() => {
    router.back()
  }, [router])

  if (!member) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.emptyContainer}>
          <Text variant="bodyMedium" style={styles.emptyText}>
            Miembro no encontrado
          </Text>
          <Button onPress={handleCancel} style={styles.button}>
            Volver
          </Button>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <Text variant="headlineSmall" style={styles.title}>
          Editar Miembro
        </Text>

        {/* Name Field */}
        <View style={styles.section}>
          <Text variant="labelMedium" style={styles.label}>
            Nombre *
          </Text>
          <TextInput
            mode="outlined"
            value={name}
            onChangeText={setName}
            placeholder="Nombre del miembro"
            style={styles.input}
          />
        </View>

        {/* Income Field */}
        <View style={styles.section}>
          <Text variant="labelMedium" style={styles.label}>
            Ingreso Mensual (opcional)
          </Text>
          <View style={styles.incomeContainer}>
            <Text style={styles.currencyPrefix}>$</Text>
            <TextInput
              mode="outlined"
              value={income}
              onChangeText={setIncome}
              placeholder="0.00"
              keyboardType="decimal-pad"
              style={styles.incomeInput}
            />
          </View>
          <Text variant="labelSmall" style={styles.helperText}>
            Usado para distribuir gastos proporcionalmente al ingreso
          </Text>
        </View>

        {/* Role Selection */}
        <View style={styles.section}>
          <Text variant="labelMedium" style={styles.label}>
            Rol *
          </Text>
          <Menu
            visible={roleMenuVisible}
            onDismiss={() => setRoleMenuVisible(false)}
            anchor={
              <TouchableOpacity
                onPress={() => setRoleMenuVisible(true)}
                style={styles.menuTrigger}
              >
                <Text variant="bodyMedium" style={styles.menuTriggerText}>
                  {role === 'admin' ? '👑 Administrador' : '👤 Miembro'}
                </Text>
                <Text style={styles.menuTriggerChevron}>▼</Text>
              </TouchableOpacity>
            }
          >
            <Menu.Item
              title="👤 Miembro"
              onPress={() => {
                setRole('member')
                setRoleMenuVisible(false)
              }}
              style={role === 'member' && styles.menuItemSelected}
            />
            <Menu.Item
              title="👑 Administrador"
              onPress={() => {
                setRole('admin')
                setRoleMenuVisible(false)
              }}
              style={role === 'admin' && styles.menuItemSelected}
            />
          </Menu>
        </View>

        {/* Info Card */}
        <Card style={styles.infoCard}>
          <Card.Content>
            <Text variant="labelSmall" style={styles.infoLabel}>
              ℹ️ Información
            </Text>
            <Text variant="bodySmall" style={styles.infoText}>
              Los administradores pueden añadir/remover miembros y gestionar el household.
            </Text>
          </Card.Content>
        </Card>

        {/* Action Buttons */}
        <View style={styles.buttonContainer}>
          <Button
            mode="outlined"
            onPress={handleCancel}
            style={styles.button}
            disabled={isLoading}
          >
            Cancelar
          </Button>
          <Button
            mode="contained"
            onPress={handleSave}
            style={styles.button}
            disabled={isLoading}
            loading={isLoading}
          >
            Guardar
          </Button>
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
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 16
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24
  },
  emptyText: {
    color: '#757575',
    marginBottom: 16
  },
  title: {
    fontWeight: '600',
    marginBottom: 24,
    color: '#1B1B1F'
  },
  section: {
    marginBottom: 20
  },
  label: {
    color: '#1B1B1F',
    fontWeight: '500',
    marginBottom: 8
  },
  input: {
    backgroundColor: '#FFFFFF'
  },
  incomeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#BDBDBD',
    borderRadius: 8,
    backgroundColor: '#FFFFFF'
  },
  currencyPrefix: {
    fontSize: 16,
    fontWeight: '600',
    color: '#757575',
    marginRight: 4
  },
  incomeInput: {
    flex: 1,
    backgroundColor: 'transparent',
    paddingVertical: 12
  },
  helperText: {
    color: '#BDBDBD',
    marginTop: 8
  },
  menuTrigger: {
    borderWidth: 1,
    borderColor: '#BDBDBD',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF'
  },
  menuTriggerText: {
    color: '#1B1B1F',
    fontWeight: '500'
  },
  menuTriggerChevron: {
    fontSize: 12,
    color: '#757575'
  },
  menuItemSelected: {
    backgroundColor: '#F5F5F5'
  },
  infoCard: {
    marginVertical: 24,
    backgroundColor: '#E8F5E9',
    borderRadius: 8
  },
  infoLabel: {
    color: '#2E7D32',
    fontWeight: '600',
    marginBottom: 4
  },
  infoText: {
    color: '#388E3C',
    lineHeight: 18
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
    marginBottom: 24
  },
  button: {
    flex: 1
  }
})
