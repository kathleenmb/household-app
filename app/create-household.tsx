// app/create-household.tsx
/**
 * Create Household Screen
 * Formulario para crear un nuevo household
 */

import { useCallback, useState } from 'react'
import { View, StyleSheet, ScrollView, Alert, TouchableOpacity } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Text, TextInput, Button, Card, Menu } from 'react-native-paper'
import { useRouter } from 'expo-router'
import { useHousehold } from '@/src/hooks/useHousehold'
import { DistributionModel } from '@/src/database/models/types'

export default function CreateHouseholdScreen() {
  const router = useRouter()
  const { createHousehold } = useHousehold()

  const [householdName, setHouseholdName] = useState('')
  const [distributionModel, setDistributionModel] = useState<DistributionModel>('equal')
  const [isLoading, setIsLoading] = useState(false)
  const [distributionMenuVisible, setDistributionMenuVisible] = useState(false)

  const handleCreate = useCallback(async () => {
    if (!householdName.trim()) {
      Alert.alert('Error', 'El nombre del household es requerido')
      return
    }

    setIsLoading(true)
    try {
      await createHousehold({
        name: householdName,
        distributionModel
      })

      // Show success and let useFocusEffect in _layout.tsx handle navigation to select-member
      Alert.alert('Éxito', 'Household creado correctamente', [
        {
          text: 'OK',
          onPress: () => router.back()
        }
      ])
    } catch (error) {
      Alert.alert('Error', 'No se pudo crear el household')
      console.error('Error creating household:', error)
    } finally {
      setIsLoading(false)
    }
  }, [householdName, distributionModel, createHousehold, router])

  const handleCancel = useCallback(() => {
    router.back()
  }, [router])

  const getDistributionDescription = (model: DistributionModel): string => {
    switch (model) {
      case 'equal':
        return 'Cada miembro paga por igual'
      case 'proportional':
        return 'Distribuir según ingreso mensual'
      case 'mixed':
        return 'Mezcla de igual y proporcional'
      default:
        return ''
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <Text variant="headlineSmall" style={styles.title}>
          Crear Household
        </Text>

        {/* Name Field */}
        <View style={styles.section}>
          <Text variant="labelMedium" style={styles.label}>
            Nombre del Household *
          </Text>
          <TextInput
            mode="outlined"
            value={householdName}
            onChangeText={setHouseholdName}
            placeholder="Ej: Departamento 2B, Casa de Playa"
            style={styles.input}
          />
        </View>

        {/* Distribution Model Selection */}
        <View style={styles.section}>
          <Text variant="labelMedium" style={styles.label}>
            Modelo de Distribución *
          </Text>
          <Text variant="labelSmall" style={styles.sublabel}>
            Cómo se distribuirán los gastos entre miembros
          </Text>

          <Menu
            visible={distributionMenuVisible}
            onDismiss={() => setDistributionMenuVisible(false)}
            anchor={
              <TouchableOpacity
                onPress={() => setDistributionMenuVisible(true)}
                style={styles.menuTrigger}
              >
                <View>
                  <Text variant="bodyMedium" style={styles.menuTriggerText}>
                    {distributionModel === 'equal' && '👥 Igualitario'}
                    {distributionModel === 'proportional' && '💰 Proporcional al Ingreso'}
                    {distributionModel === 'mixed' && '⚖️ Mixto'}
                  </Text>
                  <Text variant="labelSmall" style={styles.menuTriggerDescription}>
                    {getDistributionDescription(distributionModel)}
                  </Text>
                </View>
                <Text style={styles.menuTriggerChevron}>▼</Text>
              </TouchableOpacity>
            }
          >
            <Menu.Item
              title="👥 Igualitario"
              onPress={() => {
                setDistributionModel('equal')
                setDistributionMenuVisible(false)
              }}
              style={distributionModel === 'equal' && styles.menuItemSelected}
            />
            <Menu.Item
              title="💰 Proporcional al Ingreso"
              onPress={() => {
                setDistributionModel('proportional')
                setDistributionMenuVisible(false)
              }}
              style={distributionModel === 'proportional' && styles.menuItemSelected}
            />
            <Menu.Item
              title="⚖️ Mixto"
              onPress={() => {
                setDistributionModel('mixed')
                setDistributionMenuVisible(false)
              }}
              style={distributionModel === 'mixed' && styles.menuItemSelected}
            />
          </Menu>
        </View>

        {/* Distribution Model Info Cards */}
        <Card style={styles.infoCard}>
          <Card.Content>
            <Text variant="labelSmall" style={styles.infoTitle}>
              📊 Cómo funciona cada modelo:
            </Text>
            <View style={styles.infoItem}>
              <Text variant="labelSmall" style={styles.infoLabel}>
                Igualitario
              </Text>
              <Text variant="bodySmall" style={styles.infoText}>
                Divide cada gasto equitativamente entre todos los miembros. Perfecto para
                compañeros de cuarto con ingresos similares.
              </Text>
            </View>

            <View style={styles.infoItem}>
              <Text variant="labelSmall" style={styles.infoLabel}>
                Proporcional al Ingreso
              </Text>
              <Text variant="bodySmall" style={styles.infoText}>
                Distribuye los gastos basado en el ingreso mensual de cada miembro. Ideal para
                familias o grupos con ingresos distintos.
              </Text>
            </View>

            <View style={styles.infoItem}>
              <Text variant="labelSmall" style={styles.infoLabel}>
                Mixto
              </Text>
              <Text variant="bodySmall" style={styles.infoText}>
                Algunos gastos se dividen igualmente, otros proporcionalmente. Flexible y
                personalizable.
              </Text>
            </View>
          </Card.Content>
        </Card>

        {/* Important Note */}
        <Card style={[styles.infoCard, styles.noteCard]}>
          <Card.Content>
            <Text variant="labelSmall" style={styles.noteTitle}>
              ℹ️ Nota importante
            </Text>
            <Text variant="bodySmall" style={styles.noteText}>
              Puedes cambiar el modelo de distribución más adelante en la configuración del
              household.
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
            onPress={handleCreate}
            style={styles.button}
            disabled={isLoading}
            loading={isLoading}
          >
            Crear Household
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
  sublabel: {
    color: '#757575',
    marginBottom: 12
  },
  input: {
    backgroundColor: '#FFFFFF'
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
    fontWeight: '600',
    marginBottom: 2
  },
  menuTriggerDescription: {
    color: '#BDBDBD'
  },
  menuTriggerChevron: {
    fontSize: 12,
    color: '#757575'
  },
  menuItemSelected: {
    backgroundColor: '#F5F5F5'
  },
  infoCard: {
    marginVertical: 16,
    backgroundColor: '#FFFFFF'
  },
  infoTitle: {
    fontWeight: '600',
    color: '#1B1B1F',
    marginBottom: 12
  },
  infoItem: {
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE'
  },
  infoLabel: {
    fontWeight: '600',
    color: '#6200EE',
    marginBottom: 4
  },
  infoText: {
    color: '#757575',
    lineHeight: 18
  },
  noteCard: {
    backgroundColor: '#E3F2FD',
    borderRadius: 8
  },
  noteTitle: {
    fontWeight: '600',
    color: '#1565C0',
    marginBottom: 4
  },
  noteText: {
    color: '#1976D2',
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
