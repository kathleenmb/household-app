// app/payments.tsx
/**
 * Payments Screen
 * Vista de pagos pendientes del usuario
 */

import { EmptyState } from '@/src/components'
import { useHouseholdStore, useMemberStore, usePaymentStore } from '@/src/store'
import { formatCurrency } from '@/src/utils/formatting'
import { useMemo, useCallback } from 'react'
import { FlatList, StyleSheet, View, Alert } from 'react-native'
import { Card, Text, Button } from 'react-native-paper'
import { SafeAreaView } from 'react-native-safe-area-context'

export default function PaymentsScreen() {
  const { currentHousehold } = useHouseholdStore()
  const { payments, markPaymentAsCompleted } = usePaymentStore()
  const { members, currentMember } = useMemberStore()

  // Get pending payments for current household
  const pendingPayments = useMemo(() => {
    if (!currentHousehold) return []

    return payments.filter(
      (p) => p.householdId === currentHousehold.id && p.status === 'pending'
    )
  }, [currentHousehold, payments])

  // Handle marking payment as completed
  const handleCompletePayment = useCallback((paymentId: string, fromName: string, toName: string, amount: number) => {
    Alert.alert(
      'Confirmar pago',
      `¿${fromName} ha pagado $${formatCurrency(amount)} a ${toName}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar',
          onPress: () => {
            markPaymentAsCompleted(paymentId)
            Alert.alert('Éxito', 'Pago marcado como completado')
          }
        }
      ]
    )
  }, [markPaymentAsCompleted])

  if (!currentHousehold) {
    return (
      <SafeAreaView style={styles.container}>
        <EmptyState
          icon="alert"
          title="Sin Household"
          description="No hay un household activo"
        />
      </SafeAreaView>
    )
  }

  const renderPaymentItem = ({ item }: { item: any }) => {
    // Get member names
    const fromMember = members.find((m) => m.id === item.fromMemberId)
    const toMember = members.find((m) => m.id === item.toMemberId)

    const fromName = fromMember?.name || 'Desconocido'
    const toName = toMember?.name || 'Desconocido'

    // Check if current member is the one who should receive the payment
    const isCurrentMemberReceiver = currentMember && item.toMemberId === currentMember.id

    // Format category and description
    let categoryText = ''
    if (item.category && item.category.trim()) {
      categoryText = item.category.trim()
    }
    if (item.description && item.description.trim()) {
      categoryText += categoryText ? ` - ${item.description.trim()}` : item.description.trim()
    }

    return (
      <Card style={styles.paymentCard}>
        <Card.Content>
          <View style={styles.paymentRow}>
            <View style={styles.paymentInfo}>
              <Text variant="bodyMedium" style={styles.paymentDescription}>
                {fromName} paga a {toName}
              </Text>
              {categoryText && (
                <Text variant="bodySmall" style={styles.categoryText}>
                  {categoryText}
                </Text>
              )}
              <Text variant="headlineSmall" style={styles.paymentAmount}>
                {formatCurrency(item.amount)}
              </Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: '#FFE0B2' }]}>
              <Text variant="labelSmall" style={styles.statusText}>
                {item.status}
              </Text>
            </View>
          </View>
          {isCurrentMemberReceiver ? (
            <Button
              mode="contained"
              onPress={() => handleCompletePayment(item.id, fromName, toName, item.amount)}
              style={styles.completeButton}
            >
              Marcar como pagado
            </Button>
          ) : (
            <Text variant="bodySmall" style={styles.waitingText}>
              Esperando confirmación de {toName}
            </Text>
          )}
        </Card.Content>
      </Card>
    )
  }

  return (
    <SafeAreaView style={styles.container}>
      {pendingPayments.length > 0 ? (
        <FlatList
          data={pendingPayments}
          keyExtractor={(item) => item.id}
          renderItem={renderPaymentItem}
          ListHeaderComponent={
            <View style={styles.header}>
              <Text variant="headlineSmall" style={styles.title}>
                Pagos Pendientes
              </Text>
            </View>
          }
          contentContainerStyle={styles.listContent}
          scrollEnabled={true}
        />
      ) : (
        <View style={styles.emptyContainer}>
          <View style={styles.header}>
            <Text variant="headlineSmall" style={styles.title}>
              Pagos Pendientes
            </Text>
          </View>
          <EmptyState
            icon="plus"
            title="Sin Pagos Pendientes"
            description="¡No tienes pagos pendientes!"
          />
        </View>
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA'
  },
  listContent: {
    paddingHorizontal: 16,
    paddingVertical: 16
  },
  emptyContainer: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 16
  },
  header: {
    marginBottom: 24
  },
  title: {
    fontWeight: '600',
    color: '#1B1B1F'
  },
  paymentCard: {
    marginBottom: 12,
    backgroundColor: '#FFFFFF',
    elevation: 1
  },
  paymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  paymentInfo: {
    flex: 1
  },
  paymentAmount: {
    fontWeight: '600',
    color: '#1B1B1F',
    marginTop: 8
  },
  paymentDescription: {
    color: '#757575',
    marginBottom: 4
  },
  categoryText: {
    color: '#9E9E9E',
    marginBottom: 8,
    fontSize: 13
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4
  },
  statusText: {
    fontWeight: '600',
    color: '#F57C00'
  },
  completeButton: {
    marginTop: 12,
    backgroundColor: '#00C853'
  },
  waitingText: {
    marginTop: 12,
    color: '#757575',
    fontStyle: 'italic',
    textAlign: 'center'
  }
})
