// app/onboarding.tsx
/**
 * Onboarding Screen
 * Asistente para crear un nuevo household
 */

import { useCallback, useState } from 'react'
import { View, StyleSheet, ScrollView, Alert, TextInput } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Text, Button, Card } from 'react-native-paper'
import { useRouter } from 'expo-router'
import { useHousehold } from '@/src/hooks/useHousehold'
import { useMembers } from '@/src/hooks/useMembers'

type DistributionModel = 'equal' | 'proportional' | 'mixed'

interface NewMember {
  id: string
  name: string
  monthlyIncome?: number
}

export default function OnboardingScreen() {
  const router = useRouter()
  const { createHousehold } = useHousehold()
  const { createMember } = useMembers(null)

  const [activeStep, setActiveStep] = useState(0)
  const [householdName, setHouseholdName] = useState('')
  const [members, setMembers] = useState<NewMember[]>([])
  const [newMemberName, setNewMemberName] = useState('')
  const [newMemberIncome, setNewMemberIncome] = useState('')
  const [distributionModel, setDistributionModel] = useState<DistributionModel>('equal')
  const [isCreating, setIsCreating] = useState(false)

  const handleAddMember = useCallback(() => {
    if (!newMemberName.trim()) {
      Alert.alert('Error', 'El nombre del miembro es requerido')
      return
    }

    const newMember: NewMember = {
      id: Date.now().toString(),
      name: newMemberName,
      monthlyIncome: newMemberIncome ? parseFloat(newMemberIncome) : undefined
    }

    setMembers([...members, newMember])
    setNewMemberName('')
    setNewMemberIncome('')
  }, [newMemberName, newMemberIncome, members])

  const handleRemoveMember = useCallback(
    (memberId: string) => {
      setMembers(members.filter(m => m.id !== memberId))
    },
    [members]
  )

  const handleNext = useCallback(() => {
    if (activeStep === 0) {
      if (!householdName.trim()) {
        Alert.alert('Error', 'El nombre del household es requerido')
        return
      }
      setActiveStep(1)
    } else if (activeStep === 1) {
      if (members.length === 0) {
        Alert.alert('Error', 'Debes añadir al menos un miembro')
        return
      }
      setActiveStep(2)
    } else if (activeStep === 2) {
      setActiveStep(3)
    }
  }, [activeStep, householdName, members])

  const handleBack = useCallback(() => {
    setActiveStep(Math.max(0, activeStep - 1))
  }, [activeStep])

  const handleCreate = useCallback(async () => {
    setIsCreating(true)
    try {
      // Create household
      const household = await createHousehold({
        name: householdName,
        distributionModel
      })

      if (!household) {
        Alert.alert('Error', 'No se pudo crear el household')
        setIsCreating(false)
        return
      }

      // Create members
      for (const member of members) {
        await createMember({
          householdId: household.id,
          name: member.name,
          monthlyIncome: member.monthlyIncome,
          role: 'member'
        })
      }

      Alert.alert('Éxito', 'Household creado correctamente', [
        {
          text: 'OK',
          onPress: () => router.replace('/') // Go to home screen
        }
      ])
    } catch (error) {
      console.error('Error creating household:', error)
      Alert.alert('Error', 'No se pudo crear el household')
    } finally {
      setIsCreating(false)
    }
  }, [householdName, members, distributionModel, createHousehold, createMember, router])

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text variant="headlineSmall" style={styles.title}>
            Bienvenido a Household
          </Text>
          <Text variant="bodyMedium" style={styles.subtitle}>
            Vamos a crear un nuevo household para compartir gastos
          </Text>
        </View>

        {/* Step Indicator */}
        <View style={styles.stepIndicator}>
          <Text style={styles.stepIndicatorText}>
            Paso {activeStep + 1} de 4
          </Text>
        </View>

        {/* Step 1: Household Name */}
        {activeStep === 0 && (
          <View style={styles.stepContent}>
            <Text variant="bodyMedium" style={styles.stepLabel}>
              ¿Cuál será el nombre de tu household?
            </Text>
            <TextInput
              style={styles.textInput}
              placeholder="ej: Casa de María"
              value={householdName}
              onChangeText={setHouseholdName}
              editable={!isCreating}
            />
          </View>
        )}

        {/* Step 2: Add Members */}
        {activeStep === 1 && (
          <View style={styles.stepContent}>
            <Text variant="bodyMedium" style={styles.stepLabel}>
              Añade los miembros del household
            </Text>

            {/* Add Member Form */}
            <Card style={styles.card}>
              <Card.Content>
                <Text variant="labelSmall" style={styles.inputLabel}>
                  Nombre *
                </Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="ej: María"
                  value={newMemberName}
                  onChangeText={setNewMemberName}
                  editable={!isCreating}
                />

                <Text variant="labelSmall" style={[styles.inputLabel, { marginTop: 12 }]}>
                  Ingreso Mensual (opcional)
                </Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="ej: 2000"
                  value={newMemberIncome}
                  onChangeText={setNewMemberIncome}
                  keyboardType="numeric"
                  editable={!isCreating}
                />

                <Button
                  mode="outlined"
                  onPress={handleAddMember}
                  style={styles.addButton}
                  disabled={isCreating}
                >
                  Añadir miembro
                </Button>
              </Card.Content>
            </Card>

            {/* Members List */}
            {members.length > 0 && (
              <View style={styles.membersList}>
                <Text variant="labelSmall" style={styles.membersTitle}>
                  Miembros ({members.length}):
                </Text>
                {members.map((member) => (
                  <Card key={member.id} style={styles.memberCard}>
                    <Card.Content style={styles.memberContent}>
                      <View style={styles.memberInfo}>
                        <Text variant="bodySmall" style={styles.memberName}>
                          {member.name}
                        </Text>
                        {member.monthlyIncome && (
                          <Text variant="labelSmall" style={styles.memberIncome}>
                            Ingreso: ${member.monthlyIncome}/mes
                          </Text>
                        )}
                      </View>
                      <Button
                        mode="text"
                        onPress={() => handleRemoveMember(member.id)}
                        disabled={isCreating}
                        labelStyle={styles.removeLabel}
                      >
                        Remover
                      </Button>
                    </Card.Content>
                  </Card>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Step 3: Distribution Model */}
        {activeStep === 2 && (
          <View style={styles.stepContent}>
            <Text variant="bodyMedium" style={styles.stepLabel}>
              ¿Cómo quieres distribuir los gastos?
            </Text>

            <View style={styles.optionsContainer}>
              <Card
                style={[
                  styles.optionCard,
                  distributionModel === 'equal' && styles.optionCardSelected
                ]}
                onPress={() => setDistributionModel('equal')}
              >
                <Card.Content>
                  <Text
                    variant="labelLarge"
                    style={[
                      styles.optionTitle,
                      distributionModel === 'equal' && styles.optionTitleSelected
                    ]}
                  >
                    Partes Iguales
                  </Text>
                  <Text
                    variant="bodySmall"
                    style={[
                      styles.optionDescription,
                      distributionModel === 'equal' && styles.optionDescriptionSelected
                    ]}
                  >
                    Cada miembro paga la misma parte de cada gasto
                  </Text>
                </Card.Content>
              </Card>

              <Card
                style={[
                  styles.optionCard,
                  distributionModel === 'proportional' && styles.optionCardSelected
                ]}
                onPress={() => setDistributionModel('proportional')}
              >
                <Card.Content>
                  <Text
                    variant="labelLarge"
                    style={[
                      styles.optionTitle,
                      distributionModel === 'proportional' && styles.optionTitleSelected
                    ]}
                  >
                    Proporcional al Ingreso
                  </Text>
                  <Text
                    variant="bodySmall"
                    style={[
                      styles.optionDescription,
                      distributionModel === 'proportional' && styles.optionDescriptionSelected
                    ]}
                  >
                    Quien gana más paga más proporcionalmente
                  </Text>
                </Card.Content>
              </Card>

              <Card
                style={[
                  styles.optionCard,
                  distributionModel === 'mixed' && styles.optionCardSelected
                ]}
                onPress={() => setDistributionModel('mixed')}
              >
                <Card.Content>
                  <Text
                    variant="labelLarge"
                    style={[
                      styles.optionTitle,
                      distributionModel === 'mixed' && styles.optionTitleSelected
                    ]}
                  >
                    Mixto
                  </Text>
                  <Text
                    variant="bodySmall"
                    style={[
                      styles.optionDescription,
                      distributionModel === 'mixed' && styles.optionDescriptionSelected
                    ]}
                  >
                    Mezcla de ambos modelos según la categoría
                  </Text>
                </Card.Content>
              </Card>
            </View>
          </View>
        )}

        {/* Step 4: Confirmation */}
        {activeStep === 3 && (
          <View style={styles.stepContent}>
            <Text variant="bodyMedium" style={styles.stepLabel}>
              Resumen de tu nuevo household
            </Text>

            <Card style={styles.card}>
              <Card.Content>
                <View style={styles.summaryRow}>
                  <Text variant="labelSmall" style={styles.summaryLabel}>
                    Household
                  </Text>
                  <Text variant="bodySmall" style={styles.summaryValue}>
                    {householdName}
                  </Text>
                </View>

                <View style={styles.summaryRow}>
                  <Text variant="labelSmall" style={styles.summaryLabel}>
                    Miembros
                  </Text>
                  <Text variant="bodySmall" style={styles.summaryValue}>
                    {members.length}
                  </Text>
                </View>

                <View style={styles.summaryRow}>
                  <Text variant="labelSmall" style={styles.summaryLabel}>
                    Distribución
                  </Text>
                  <Text variant="bodySmall" style={styles.summaryValue}>
                    {distributionModel === 'equal'
                      ? 'Partes Iguales'
                      : distributionModel === 'proportional'
                        ? 'Proporcional'
                        : 'Mixto'}
                  </Text>
                </View>
              </Card.Content>
            </Card>

            <Text variant="bodySmall" style={styles.confirmationText}>
              ¡Todo listo! Presiona el botón de abajo para crear tu household.
            </Text>
          </View>
        )}

        {/* Action Buttons */}
        <View style={styles.buttonContainer}>
          {activeStep > 0 && (
            <Button
              mode="outlined"
              onPress={handleBack}
              style={styles.button}
              disabled={isCreating}
            >
              Atrás
            </Button>
          )}

          {activeStep < 3 ? (
            <Button
              mode="contained"
              onPress={handleNext}
              style={[styles.button, { flex: 1 }]}
              disabled={isCreating}
            >
              Siguiente
            </Button>
          ) : (
            <Button
              mode="contained"
              onPress={handleCreate}
              style={[styles.button, { flex: 1 }]}
              loading={isCreating}
              disabled={isCreating}
            >
              Crear Household
            </Button>
          )}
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
    paddingVertical: 24
  },
  header: {
    marginBottom: 32,
    alignItems: 'center'
  },
  title: {
    fontWeight: '600',
    color: '#1B1B1F',
    marginBottom: 8
  },
  subtitle: {
    color: '#757575',
    textAlign: 'center'
  },
  stepIndicator: {
    marginBottom: 24,
    paddingVertical: 12,
    backgroundColor: '#E8E8FF',
    borderRadius: 8,
    paddingHorizontal: 16
  },
  stepIndicatorText: {
    color: '#6200EE',
    fontWeight: '600',
    textAlign: 'center'
  },
  stepContent: {
    paddingVertical: 16
  },
  stepLabel: {
    fontWeight: '500',
    color: '#1B1B1F',
    marginBottom: 16
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#BDBDBD',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
    fontSize: 14,
    color: '#1B1B1F',
    height: 48
  },
  inputLabel: {
    color: '#1B1B1F',
    fontWeight: '500',
    marginBottom: 8
  },
  card: {
    backgroundColor: '#FFFFFF',
    elevation: 1,
    marginBottom: 16
  },
  addButton: {
    marginTop: 12
  },
  membersList: {
    marginTop: 16
  },
  membersTitle: {
    color: '#757575',
    marginBottom: 12,
    fontWeight: '500'
  },
  memberCard: {
    backgroundColor: '#FFFFFF',
    elevation: 1,
    marginBottom: 8
  },
  memberContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8
  },
  memberInfo: {
    flex: 1
  },
  memberName: {
    fontWeight: '500',
    color: '#1B1B1F'
  },
  memberIncome: {
    color: '#757575',
    marginTop: 4
  },
  removeLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#B00020'
  },
  optionsContainer: {
    gap: 12
  },
  optionCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#EEEEEE',
    elevation: 0
  },
  optionCardSelected: {
    borderColor: '#6200EE',
    backgroundColor: '#F3E5F5'
  },
  optionTitle: {
    fontWeight: '600',
    color: '#1B1B1F',
    marginBottom: 4
  },
  optionTitleSelected: {
    color: '#6200EE'
  },
  optionDescription: {
    color: '#757575'
  },
  optionDescriptionSelected: {
    color: '#6200EE'
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE'
  },
  summaryLabel: {
    color: '#757575',
    fontWeight: '500'
  },
  summaryValue: {
    fontWeight: '600',
    color: '#1B1B1F'
  },
  confirmationText: {
    color: '#757575',
    marginTop: 16,
    textAlign: 'center'
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
    marginHorizontal: -16,
    paddingHorizontal: 16
  },
  button: {
    flex: 1
  }
})
