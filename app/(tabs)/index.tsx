// app/(tabs)/index.tsx
/**
 * Dashboard / Balance Screen
 * Shows balance overview, recent expenses, and household info
 */

import { BalanceCard, EmptyState, ExpenseCard } from '@/src/components'
import { useExpenses } from '@/src/hooks/useExpenses'
import { useHousehold } from '@/src/hooks/useHousehold'
import { useMembers } from '@/src/hooks/useMembers'
import { usePayments } from '@/src/hooks/usePayments'
import { useExpenseStore, useMemberStore } from '@/src/store'
import { formatCurrency } from '@/src/utils/formatting'
import { useRouter } from 'expo-router'
import { useCallback, useMemo, useState } from 'react'
import { Alert, ScrollView, StyleSheet, TouchableOpacity, View, RefreshControl } from 'react-native'
import { Button, Card, FAB, Text } from 'react-native-paper'

export default function DashboardScreen() {
  const router = useRouter()
  const { currentHousehold } = useHousehold()
  const { currentMember } = useMemberStore()
  const { members } = useMembers(currentHousehold?.id ?? null)
  const { expenses } = useExpenses(currentHousehold?.id ?? null)
  const { pendingPayments } = usePayments(currentHousehold?.id)
  const { deleteExpense } = useExpenseStore()
  const [isRefreshing, setIsRefreshing] = useState(false)

  // Force refresh data
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true)
    // Trigger re-render by waiting a moment
    await new Promise(resolve => setTimeout(resolve, 500))
    setIsRefreshing(false)
  }, [])

  const handleAddExpense = useCallback(() => {
    router.push('/add-expense')
  }, [router])

  const handleExpensePress = useCallback(
    (expenseId: string) => {
      router.push({
        pathname: '/expense-detail',
        params: { id: expenseId }
      })
    },
    [router]
  )

  const handleEditExpense = useCallback((expenseId: string) => {
    router.push(`/add-expense?expenseId=${expenseId}`)
  }, [router])

  const handleDeleteExpense = useCallback((expenseId: string) => {
    try {
      deleteExpense(expenseId)
    } catch (error) {
      Alert.alert('Error', 'No se pudo eliminar el gasto')
      console.error('Error deleting expense:', error)
    }
  }, [deleteExpense])

  // Recent expenses (last 5)
  const displayExpenses = useMemo(() => {
    if (!expenses) return []
    return expenses.slice(0, 5)
  }, [expenses])

  // Pending payments count
  const pendingPaymentsCount = useMemo(() => {
    if (!pendingPayments) return 0
    return pendingPayments.length
  }, [pendingPayments])

  if (!currentHousehold) {
    return (
      <ScrollView style={styles.container}>
        <EmptyState
          icon="users"
          title="Sin Household"
          description="No hay un household activo. Crea uno o únete a uno existente."
          actionLabel="Crear Household"
          onAction={() => router.push('/onboarding')}
        />
      </ScrollView>
    )
  }

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} />}
    >
      {/* Household Info Card */}
      <Card style={styles.householdCard}>
        <Card.Content>
          <View style={styles.householdHeader}>
            <View style={styles.householdInfo}>
              <Text variant="labelMedium" style={styles.householdLabel}>
                Household Activo
              </Text>
              <Text variant="headlineSmall" style={styles.householdName}>
                {currentHousehold.name}
              </Text>
              <Text variant="bodySmall" style={styles.householdDescription}>
                {members?.length || 0} miembros
              </Text>
            </View>
            <Button
              mode="text"
              icon="account-switch"
              onPress={() => router.push('/select-member')}
              style={styles.changeMemberButton}
            >
              {currentMember ? currentMember.name.split(' ')[0] : 'Seleccionar'}
            </Button>
          </View>
        </Card.Content>
      </Card>

      {/* Balance Card */}
      {members && members.length > 0 && currentHousehold && currentMember ? (
        <BalanceCard
          householdId={currentHousehold.id}
          memberId={currentMember.id}
        />
      ) : members && members.length > 0 && currentHousehold ? (
        <Card style={styles.balanceCardPlaceholder}>
          <Card.Content>
            <View style={styles.placeholderContent}>
              <Text variant="bodyMedium" style={styles.placeholderText}>
                Selecciona tu perfil arriba para ver el balance
              </Text>
            </View>
          </Card.Content>
        </Card>
      ) : null}

      {/* Pending Payments Alert */}
      {pendingPaymentsCount > 0 && (
        <Card style={[styles.alertCard, styles.pendingAlert]}>
          <Card.Content>
            <View style={styles.alertContent}>
              <Text variant="labelMedium" style={styles.alertText}>
                ⚠️ Tienes {pendingPaymentsCount} pago(s) pendiente(s)
              </Text>
              <Button
                mode="text"
                labelStyle={styles.alertButtonLabel}
                onPress={() => router.push('/payments')}
              >
                Ver detalles
              </Button>
            </View>
          </Card.Content>
        </Card>
      )}

      {/* Recent Expenses Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Gastos Recientes
          </Text>
          <TouchableOpacity onPress={() => router.push('/expenses')}>
            <Text style={styles.viewAllLink}>Ver todo</Text>
          </TouchableOpacity>
        </View>

        {displayExpenses && displayExpenses.length > 0 ? (
          <View>
            {displayExpenses.map((expense) => {
              // Obtener el miembro que pagó
              const paidByMember = members?.find(m => m.id === expense.paidById)
              const enrichedExpense = {
                ...expense,
                paidBy: paidByMember
              }

              return (
                <View key={expense.id}>
                  <ExpenseCard
                    expense={enrichedExpense as any}
                    showActions={true}
                    onPress={() => handleExpensePress(expense.id)}
                    onEdit={() => handleEditExpense(expense.id)}
                    onDelete={() => handleDeleteExpense(expense.id)}
                  />
                </View>
              )
            })}
          </View>
        ) : (
          <View style={styles.emptyExpenses}>
            <Text variant="bodyMedium" style={styles.emptyText}>
              Sin gastos aún
            </Text>
            <Button mode="contained" onPress={handleAddExpense} style={styles.addButton}>
              Registrar primer gasto
            </Button>
          </View>
        )}
      </View>

      {/* Member List */}
      {members && members.length > 0 && (
        <View style={styles.section}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Miembros del Household
          </Text>
          {members.slice(0, 3).map((member) => (
            <Card key={member.id} style={styles.memberCard}>
              <Card.Content>
                <View style={styles.memberInfo}>
                  <View style={styles.memberAvatar}>
                    <Text style={styles.memberAvatarText}>
                      {member.name
                        .split(' ')
                        .map((n) => n[0])
                        .join('')}
                    </Text>
                  </View>
                  <View style={styles.memberDetails}>
                    <Text variant="bodyMedium" style={styles.memberName}>
                      {member.name}
                    </Text>
                    {member.monthlyIncome && (
                      <Text variant="bodySmall" style={styles.memberIncome}>
                        Ingreso: {formatCurrency(member.monthlyIncome)}/mes
                      </Text>
                    )}
                  </View>
                  {member.role === 'admin' && (
                    <Text variant="labelSmall" style={styles.adminBadge}>
                      ⭐ Admin
                    </Text>
                  )}
                </View>
              </Card.Content>
            </Card>
          ))}
          {members.length > 3 && (
            <TouchableOpacity onPress={() => router.push('/members')}>
              <Text style={styles.viewAllLink}>Ver todos los miembros ({members.length})</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Action Buttons */}
      <View style={styles.actionButtonsSection}>
        <Button
          mode="outlined"
          onPress={() => router.push('/settings')}
          style={styles.actionButton}
        >
          Configuración
        </Button>
        <Button
          mode="outlined"
          onPress={() => router.push('/members')}
          style={styles.actionButton}
        >
          Gestionar Miembros
        </Button>
      </View>

      {/* Floating Action Button for adding expense */}
      <FAB
        icon="plus"
        style={styles.fab}
        onPress={handleAddExpense}
        color="#FFFFFF"
        label="Gasto"
      />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA'
  },
  householdCard: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
    backgroundColor: '#FFFFFF',
    elevation: 1
  },
  householdLabel: {
    color: '#757575',
    marginBottom: 4
  },
  householdName: {
    fontWeight: '600',
    color: '#1B1B1F',
    marginBottom: 2
  },
  householdDescription: {
    color: '#BDBDBD'
  },
  alertCard: {
    marginHorizontal: 16,
    marginVertical: 8,
    backgroundColor: '#FFFFFF'
  },
  pendingAlert: {
    borderLeftWidth: 4,
    borderLeftColor: '#FFA500'
  },
  alertContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  alertText: {
    flex: 1,
    color: '#FFA500',
    fontWeight: '500'
  },
  alertButtonLabel: {
    fontSize: 12,
    fontWeight: '600'
  },
  section: {
    marginHorizontal: 16,
    marginTop: 20,
    marginBottom: 16
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12
  },
  sectionTitle: {
    fontWeight: '600',
    color: '#1B1B1F'
  },
  viewAllLink: {
    color: '#6200EE',
    fontWeight: '500',
    fontSize: 12
  },
  emptyExpenses: {
    paddingVertical: 32,
    alignItems: 'center'
  },
  emptyText: {
    color: '#757575',
    marginBottom: 16
  },
  addButton: {
    marginTop: 8
  },
  memberCard: {
    marginBottom: 12,
    backgroundColor: '#FFFFFF',
    elevation: 1
  },
  memberInfo: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  memberAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#6200EE',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12
  },
  memberAvatarText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 12
  },
  memberDetails: {
    flex: 1
  },
  memberName: {
    fontWeight: '500',
    color: '#1B1B1F'
  },
  memberIncome: {
    color: '#757575',
    marginTop: 2
  },
  adminBadge: {
    backgroundColor: '#FFF3E0',
    color: '#F57C00',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    fontWeight: '600'
  },
  actionButtonsSection: {
    marginHorizontal: 16,
    marginTop: 20,
    marginBottom: 32,
    gap: 12
  },
  actionButton: {
    borderColor: '#6200EE'
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
    backgroundColor: '#6200EE'
  },
  householdHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  householdInfo: {
    flex: 1
  },
  changeMemberButton: {
    marginLeft: 8
  },
  balanceCardPlaceholder: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 8,
    backgroundColor: '#F5F5F5',
    elevation: 1
  },
  placeholderContent: {
    paddingVertical: 16
  },
  placeholderText: {
    color: '#757575',
    textAlign: 'center'
  }
})
