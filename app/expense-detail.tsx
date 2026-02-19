// app/expense-detail.tsx
/**
 * Expense Detail Screen
 * Muestra detalles de un gasto y opciones de edición/eliminación
 */

import { CategoryIcon, EmptyState, ExpenseDistributionBreakdown, MemberAvatar } from '@/src/components'
import { useExpenses } from '@/src/hooks/useExpenses'
import { useHousehold } from '@/src/hooks/useHousehold'
import { useMembers } from '@/src/hooks/useMembers'
import {
  formatCurrency,
  formatDateFull,
  getCategoryLabel
} from '@/src/utils/formatting'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useCallback, useMemo } from 'react'
import { Alert, ScrollView, StyleSheet, View } from 'react-native'
import { Button, Card, FAB, Text } from 'react-native-paper'
import { SafeAreaView } from 'react-native-safe-area-context'

export default function ExpenseDetailScreen() {
  const router = useRouter()
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { currentHousehold } = useHousehold()
  const { members } = useMembers(currentHousehold?.id ?? null)
  const { expenses, deleteExpense } = useExpenses(currentHousehold?.id ?? null)

  // Find expense
  const expense = useMemo(
    () => expenses?.find((e) => e.id === id),
    [expenses, id]
  )

  // Find member who paid
  const paidByMember = useMemo(
    () => members?.find((m) => m.id === expense?.paidById),
    [members, expense?.paidById]
  )

  const handleEdit = useCallback(() => {
    router.push(`/add-expense?expenseId=${id}`)
  }, [router, id])

  const handleDelete = useCallback(() => {
    Alert.alert('Confirmar eliminación', '¿Estás seguro de que quieres eliminar este gasto?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          try {
            if (!id) return
            await deleteExpense(id as string)
            router.back()
            Alert.alert('Éxito', 'El gasto ha sido eliminado')
          } catch (error) {
            Alert.alert('Error', 'No se pudo eliminar el gasto')
            console.error('Error deleting expense:', error)
          }
        }
      }
    ])
  }, [id, deleteExpense, router])

  if (!expense) {
    return (
      <SafeAreaView style={styles.container}>
        <EmptyState
          icon="alert"
          title="Gasto no encontrado"
          description="No se pudo encontrar el gasto solicitado."
          actionLabel="Volver"
          onAction={() => router.back()}
        />
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.content}>
        {/* Header Card with Amount */}
        <Card style={styles.headerCard}>
          <Card.Content style={styles.headerContent}>
            <View style={styles.amountContainer}>
              <Text variant="labelMedium" style={styles.amountLabel}>
                Monto
              </Text>
              <Text variant="displaySmall" style={styles.amount}>
                {formatCurrency(expense.amount)}
              </Text>
            </View>
          </Card.Content>
        </Card>

        {/* Category Card */}
        <Card style={styles.infoCard}>
          <Card.Content>
            <View style={styles.categorySection}>
              <View style={styles.categoryIcon}>
                <CategoryIcon category={expense.category} size={40} />
              </View>
              <View style={styles.categoryInfo}>
                <Text variant="labelSmall" style={styles.sectionLabel}>
                  Categoría
                </Text>
                <Text variant="titleMedium" style={styles.categoryName}>
                  {getCategoryLabel(expense.category)}
                </Text>
              </View>
            </View>
          </Card.Content>
        </Card>

        {/* Paid By Card */}
        {paidByMember && (
          <Card style={styles.infoCard}>
            <Card.Content>
              <Text variant="labelSmall" style={styles.sectionLabel}>
                Pagado por
              </Text>
              <View style={styles.memberSection}>
                <MemberAvatar member={paidByMember as any} size="medium" />
                <View style={styles.memberInfo}>
                  <Text variant="bodyMedium" style={styles.memberName}>
                    {paidByMember.name}
                  </Text>
                </View>
              </View>
            </Card.Content>
          </Card>
        )}

        {/* Date Card */}
        <Card style={styles.infoCard}>
          <Card.Content>
            <Text variant="labelSmall" style={styles.sectionLabel}>
              Fecha
            </Text>
            <Text variant="bodyMedium" style={styles.dateText}>
              {formatDateFull(expense.date)}
            </Text>
          </Card.Content>
        </Card>

        {/* Description Card */}
        {expense.description && (
          <Card style={styles.infoCard}>
            <Card.Content>
              <Text variant="labelSmall" style={styles.sectionLabel}>
                Descripción
              </Text>
              <Text variant="bodyMedium" style={styles.descriptionText}>
                {expense.description}
              </Text>
            </Card.Content>
          </Card>
        )}

        {/* Status Card */}
        <Card style={styles.infoCard}>
          <Card.Content>
            <Text variant="labelSmall" style={styles.sectionLabel}>
              Estado
            </Text>
            <View style={[styles.statusBadge, { backgroundColor: '#F5F5F5' }]}>
              <Text variant="labelSmall" style={styles.statusText}>
                ⏳ Registrado
              </Text>
            </View>
          </Card.Content>
        </Card>

        {/* Distribution Breakdown */}
        {expense && currentHousehold && members && members.length > 0 && (
          <ExpenseDistributionBreakdown
            amount={expense.amount}
            paidById={expense.paidById}
            members={members as any}
            distributionModel={currentHousehold.distributionModel || 'equal'}
          />
        )}


        {/* Action Buttons */}
        <View style={styles.actionSection}>
          <Button
            mode="outlined"
            onPress={handleEdit}
            style={styles.actionButton}
            icon="pencil"
          >
            Editar
          </Button>
          <Button
            mode="outlined"
            onPress={handleDelete}
            style={[styles.actionButton, styles.deleteButton]}
            labelStyle={styles.deleteButtonLabel}
            icon="trash-can"
          >
            Eliminar
          </Button>
        </View>
      </ScrollView>

      {/* Floating Close Button */}
      <FAB
        icon="close"
        style={styles.fab}
        onPress={() => router.back()}
      />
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
    paddingVertical: 12
  },
  headerCard: {
    marginBottom: 16,
    backgroundColor: '#FFFFFF',
    elevation: 2
  },
  headerContent: {
    alignItems: 'center',
    paddingVertical: 24
  },
  amountContainer: {
    alignItems: 'center'
  },
  amountLabel: {
    color: '#757575',
    marginBottom: 8
  },
  amount: {
    fontWeight: '600',
    color: '#00C853'
  },
  infoCard: {
    marginBottom: 12,
    backgroundColor: '#FFFFFF',
    elevation: 1
  },
  categorySection: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  categoryIcon: {
    marginRight: 16,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center'
  },
  categoryInfo: {
    flex: 1
  },
  sectionLabel: {
    color: '#757575',
    marginBottom: 4
  },
  categoryName: {
    fontWeight: '600',
    color: '#1B1B1F'
  },
  memberSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8
  },
  memberInfo: {
    marginLeft: 12,
    flex: 1
  },
  memberName: {
    fontWeight: '500',
    color: '#1B1B1F'
  },
  dateText: {
    fontWeight: '500',
    color: '#1B1B1F',
    marginTop: 8
  },
  descriptionText: {
    color: '#424242',
    marginTop: 8,
    lineHeight: 20
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    marginTop: 8
  },
  statusText: {
    fontWeight: '600',
    color: '#1B1B1F'
  },
  distributionText: {
    color: '#757575',
    marginTop: 8,
    lineHeight: 18
  },
  distributionHighlight: {
    fontWeight: '600',
    color: '#6200EE'
  },
  actionSection: {
    marginTop: 24,
    marginBottom: 80,
    flexDirection: 'row',
    gap: 12
  },
  actionButton: {
    flex: 1,
    borderColor: '#BDBDBD'
  },
  deleteButton: {
    borderColor: '#B00020'
  },
  deleteButtonLabel: {
    color: '#B00020'
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
    backgroundColor: '#6200EE'
  }
})
