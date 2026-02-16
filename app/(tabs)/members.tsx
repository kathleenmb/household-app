// app/(tabs)/members.tsx
/**
 * Members Screen
 * Gestión de miembros del household
 */

import { useCallback, useState, useMemo } from 'react'
import { View, StyleSheet, FlatList, TouchableOpacity, Alert, TextInput } from 'react-native'
import { Text, Button, Card, Dialog, Portal, FAB, Menu, Divider } from 'react-native-paper'
import { useRouter } from 'expo-router'
import { useHouseholdStore, useMemberStore } from '@/src/store'
import { Member } from '@/src/store/memberStore'
import { MemberAvatar, EmptyState } from '@/src/components'
import { formatCurrency } from '@/src/utils/formatting'

export default function MembersScreen() {
  const router = useRouter()
  const { currentHousehold } = useHouseholdStore()
  const { members: allMembers, addMember, deleteMember: storeDeleteMember } = useMemberStore()

  const [showAddDialog, setShowAddDialog] = useState(false)
  const [newMemberName, setNewMemberName] = useState('')
  const [newMemberIncome, setNewMemberIncome] = useState('')
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null)
  const [memberMenuVisible, setMemberMenuVisible] = useState(false)

  // Filtrar miembros del household actual
  const members = useMemo(() => {
    if (!currentHousehold) return []
    return allMembers.filter(m => m.householdId === currentHousehold.id)
  }, [currentHousehold, allMembers])

  const handleAddMember = useCallback(() => {
    if (!newMemberName.trim()) {
      Alert.alert('Error', 'El nombre del miembro es requerido')
      return
    }

    if (!currentHousehold) {
      Alert.alert('Error', 'No hay household activo')
      return
    }

    try {
      addMember(
        currentHousehold.id,
        newMemberName,
        newMemberIncome ? parseFloat(newMemberIncome) : 0,
        'member'
      )

      setNewMemberName('')
      setNewMemberIncome('')
      setShowAddDialog(false)
      Alert.alert('Éxito', `${newMemberName} ha sido añadido al household`)
    } catch (error) {
      Alert.alert('Error', 'No se pudo añadir el miembro')
      console.error('Error adding member:', error)
    }
  }, [newMemberName, newMemberIncome, currentHousehold, addMember])

  const handleRemoveMember = useCallback(
    (memberId: string, memberName: string) => {
      Alert.alert('Confirmar eliminación', `¿Eliminar a ${memberName} del household?`, [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => {
            try {
              storeDeleteMember(memberId)
              Alert.alert('Éxito', `${memberName} ha sido removido`)
            } catch (error) {
              Alert.alert('Error', 'No se pudo remover el miembro')
              console.error('Error removing member:', error)
            }
          }
        }
      ])
    },
    [storeDeleteMember]
  )

  const handleEditMember = useCallback(
    (memberId: string) => {
      router.push(`/edit-member/${memberId}`)
    },
    [router]
  )

  if (!currentHousehold) {
    return (
      <View style={styles.container}>
        <EmptyState
          icon="users"
          title="Sin Household"
          description="No hay un household activo."
        />
      </View>
    )
  }

  return (
    <View style={styles.container}>
      {/* Header Stats */}
      <Card style={styles.statsCard}>
        <Card.Content>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text variant="labelSmall" style={styles.statLabel}>
                Miembros Totales
              </Text>
              <Text variant="headlineSmall" style={styles.statValue}>
                {members?.length || 0}
              </Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text variant="labelSmall" style={styles.statLabel}>
                Ingreso Combinado
              </Text>
              <Text variant="bodySmall" style={styles.statValue}>
                {formatCurrency(
                  members?.reduce((sum, m) => sum + (m.monthlyIncome || 0), 0) || 0
                )}
              </Text>
            </View>
          </View>
        </Card.Content>
      </Card>

      {/* Members List */}
      {members && members.length > 0 ? (
        <FlatList
          data={members}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <Card style={styles.memberCard}>
              <Card.Content>
                <View style={styles.memberCardContent}>
                  <View style={styles.memberInfo}>
                    <MemberAvatar member={item as any} size="medium" showRole={true} />
                    <View style={styles.memberDetails}>
                      <Text variant="bodyMedium" style={styles.memberName}>
                        {item.name}
                      </Text>
                      {item.monthlyIncome && (
                        <Text variant="bodySmall" style={styles.memberIncome}>
                          Ingreso mensual: {formatCurrency(item.monthlyIncome)}
                        </Text>
                      )}
                      <Text variant="labelSmall" style={styles.memberRole}>
                        {item.role === 'admin' ? '👑 Administrador' : '👤 Miembro'}
                      </Text>
                    </View>
                  </View>

                  {/* Action Buttons */}
                  <View style={styles.memberActions}>
                    <Menu
                      visible={selectedMemberId === item.id && memberMenuVisible}
                      onDismiss={() => setMemberMenuVisible(false)}
                      anchor={
                        <TouchableOpacity
                          onPress={() => {
                            setSelectedMemberId(item.id)
                            setMemberMenuVisible(true)
                          }}
                          style={styles.moreButton}
                        >
                          <Text style={styles.moreButtonText}>⋯</Text>
                        </TouchableOpacity>
                      }
                    >
                      <Menu.Item
                        title="Editar"
                        onPress={() => {
                          setMemberMenuVisible(false)
                          handleEditMember(item.id)
                        }}
                      />
                      <Divider />
                      <Menu.Item
                        title="Eliminar"
                        titleStyle={styles.menuItemDelete}
                        onPress={() => {
                          setMemberMenuVisible(false)
                          handleRemoveMember(item.id, item.name)
                        }}
                      />
                    </Menu>
                  </View>
                </View>
              </Card.Content>
            </Card>
          )}
          scrollEnabled={false}
          contentContainerStyle={styles.listContent}
        />
      ) : (
        <View style={styles.emptyStateContainer}>
          <EmptyState
            icon="users"
            title="Sin Miembros"
            description="Este household aún no tiene miembros. Añade el primero."
            actionLabel="Añadir Miembro"
            onAction={() => setShowAddDialog(true)}
          />
        </View>
      )}

      {/* Add Member Dialog */}
      <Portal>
        <Dialog visible={showAddDialog} onDismiss={() => setShowAddDialog(false)}>
          <Dialog.Title>Añadir Nuevo Miembro</Dialog.Title>
          <Dialog.Content>
            <View style={styles.dialogInput}>
              <Text variant="labelSmall" style={styles.inputLabel}>
                Nombre *
              </Text>
              <TextInput
                style={styles.textInput}
                placeholder="ej: María"
                value={newMemberName}
                onChangeText={setNewMemberName}
              />
            </View>

            <View style={styles.dialogInput}>
              <Text variant="labelSmall" style={styles.inputLabel}>
                Ingreso Mensual (opcional)
              </Text>
              <TextInput
                style={styles.textInput}
                placeholder="ej: 2000"
                value={newMemberIncome}
                onChangeText={setNewMemberIncome}
                keyboardType="numeric"
              />
            </View>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShowAddDialog(false)}>Cancelar</Button>
            <Button mode="contained" onPress={handleAddMember}>
              Añadir
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      {/* Floating Action Button */}
      <FAB
        icon="plus"
        style={styles.fab}
        onPress={() => setShowAddDialog(true)}
        color="#FFFFFF"
        label="Miembro"
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA'
  },
  statsCard: {
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 12,
    backgroundColor: '#FFFFFF',
    elevation: 1
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center'
  },
  statItem: {
    flex: 1,
    alignItems: 'center'
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#EEEEEE'
  },
  statLabel: {
    color: '#757575',
    marginBottom: 4
  },
  statValue: {
    fontWeight: '600',
    color: '#1B1B1F'
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 100
  },
  memberCard: {
    marginBottom: 12,
    backgroundColor: '#FFFFFF',
    elevation: 1
  },
  memberCardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  memberInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center'
  },
  memberDetails: {
    marginLeft: 12,
    flex: 1
  },
  memberName: {
    fontWeight: '600',
    color: '#1B1B1F',
    marginBottom: 2
  },
  memberIncome: {
    color: '#757575',
    marginBottom: 4
  },
  memberRole: {
    color: '#6200EE',
    fontWeight: '500'
  },
  memberActions: {
    marginLeft: 12
  },
  moreButton: {
    padding: 8,
    minHeight: 44,
    minWidth: 44,
    justifyContent: 'center',
    alignItems: 'center'
  },
  moreButtonText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#757575'
  },
  menuItemDelete: {
    color: '#B00020'
  },
  dialogInput: {
    marginVertical: 12
  },
  inputLabel: {
    color: '#1B1B1F',
    fontWeight: '500',
    marginBottom: 8
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#BDBDBD',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    height: 48,
    fontSize: 14,
    color: '#1B1B1F'
  },
  inputText: {
    color: '#1B1B1F',
    fontSize: 14
  },
  emptyStateContainer: {
    flex: 1,
    justifyContent: 'center'
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
    backgroundColor: '#6200EE'
  }
})
