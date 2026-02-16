// src/components/BalanceCard.tsx
/**
 * Tarjeta de balance
 * Muestra cuánto debe y le deben al usuario
 */

import { memo, useEffect, useState } from 'react'
import { View, StyleSheet } from 'react-native'
import { Card, Text, Button, Divider } from 'react-native-paper'
import { usePayments } from '@/src/hooks/usePayments'
import { useMembers } from '@/src/hooks/useMembers'
import { Payment } from '@/src/store/paymentStore'
import { formatCurrency } from '@/src/utils/formatting'

interface BalanceCardProps {
  householdId: string
  memberId: string
  onSettleUp?: (payments: Payment[]) => void
}

interface BalanceBreakdown {
  totalOwed: number
  totalOweMe: number
  netBalance: number
  owingTo: Array<{
    memberId: string
    memberName: string
    totalAmount: number
  }>
  owingFrom: Array<{
    memberId: string
    memberName: string
    totalAmount: number
  }>
}

/**
 * Componente BalanceCard
 * Muestra resumen del balance del usuario dentro del household
 *
 * @param householdId - ID del household
 * @param memberId - ID del miembro (usuario actual)
 * @param onSettleUp - Callback para liquidar pagos
 */
export const BalanceCard = memo<BalanceCardProps>(
  ({ householdId, memberId, onSettleUp }) => {
    const { getPaymentsByFromMember, getPaymentsByToMember, payments } = usePayments(householdId)
    const { getMembers } = useMembers(householdId)
    const [balance, setBalance] = useState<BalanceBreakdown>({
      totalOwed: 0,
      totalOweMe: 0,
      netBalance: 0,
      owingTo: [],
      owingFrom: []
    })

    // Cargar balance cuando cambia el memberId o los pagos
    useEffect(() => {
      const calculateBalance = async () => {
        try {
          const [owedPayments, receivedPayments, membersList] = await Promise.all([
            getPaymentsByFromMember(memberId),
            getPaymentsByToMember(memberId),
            getMembers()
          ])

          const memberMap = new Map(membersList.map(m => [m.id, m]))

          // Calculate totals and group by member
          let totalOwed = 0
          let totalOweMe = 0
          const owingToMap = new Map<string, number>()
          const owingFromMap = new Map<string, number>()

          // Payments I owe
          owedPayments.forEach(p => {
            if (p.status !== 'completed') {
              totalOwed += p.amount
              const current = owingToMap.get(p.toMemberId) || 0
              owingToMap.set(p.toMemberId, current + p.amount)
            }
          })

          // Payments owed to me
          receivedPayments.forEach(p => {
            if (p.status !== 'completed') {
              totalOweMe += p.amount
              const current = owingFromMap.get(p.fromMemberId) || 0
              owingFromMap.set(p.fromMemberId, current + p.amount)
            }
          })

          const owingTo = Array.from(owingToMap.entries()).map(([memberId, amount]) => ({
            memberId,
            memberName: memberMap.get(memberId)?.name || 'Unknown',
            totalAmount: amount
          }))

          const owingFrom = Array.from(owingFromMap.entries()).map(([memberId, amount]) => ({
            memberId,
            memberName: memberMap.get(memberId)?.name || 'Unknown',
            totalAmount: amount
          }))

          setBalance({
            totalOwed,
            totalOweMe,
            netBalance: totalOweMe - totalOwed,
            owingTo,
            owingFrom
          })
        } catch (error) {
          console.error('Error calculating balance:', error)
        }
      }

      calculateBalance()
    }, [memberId, getPaymentsByFromMember, getPaymentsByToMember, getMembers, payments])

    const balanceColor = balance.netBalance > 0 ? '#00C853' : balance.netBalance < 0 ? '#B00020' : '#757575'
    const balanceLabel = balance.netBalance > 0 ? 'Te deben' : balance.netBalance < 0 ? 'Debes' : 'En paz'

    return (
      <Card style={styles.card}>
        <Card.Content>
          {/* Header: Balance neto */}
          <View style={styles.balanceSection}>
            <View style={styles.balanceInfo}>
              <Text variant="labelLarge" style={styles.label}>
                Balance
              </Text>
              <Text variant="headlineLarge" style={[styles.balance, { color: balanceColor }]}>
                {formatCurrency(Math.abs(balance.netBalance))}
              </Text>
              <Text variant="bodySmall" style={[styles.balanceLabel, { color: balanceColor }]}>
                {balanceLabel}
              </Text>
            </View>

            {/* Resumen de deudas */}
            <View style={styles.summaryGrid}>
              <View style={styles.summaryItem}>
                <Text variant="labelSmall" style={styles.summaryLabel}>
                  Tú debes
                </Text>
                <Text variant="titleMedium" style={[styles.summaryAmount, { color: '#B00020' }]}>
                  {formatCurrency(balance.totalOwed)}
                </Text>
              </View>
              <View style={[styles.summaryItem, styles.summaryItemRight]}>
                <Text variant="labelSmall" style={styles.summaryLabel}>
                  Te deben
                </Text>
                <Text variant="titleMedium" style={[styles.summaryAmount, { color: '#00C853' }]}>
                  {formatCurrency(balance.totalOweMe)}
                </Text>
              </View>
            </View>
          </View>

          {/* Detalles */}
          {(balance.owingTo.length > 0 || balance.owingFrom.length > 0) && (
            <>
              <Divider style={styles.divider} />

              {/* Lo que debe */}
              {balance.owingTo.length > 0 && (
                <View style={styles.section}>
                  <Text variant="labelMedium" style={styles.sectionTitle}>
                    Tú debes a:
                  </Text>
                  {balance.owingTo.map((item, index) => (
                    <View key={index} style={styles.detailRow}>
                      <Text variant="bodySmall" style={styles.detailName}>
                        {item.memberName}
                      </Text>
                      <Text variant="bodySmall" style={[styles.detailAmount, { color: '#B00020' }]}>
                        {formatCurrency(item.totalAmount)}
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              {/* Lo que le deben */}
              {balance.owingFrom.length > 0 && (
                <View style={styles.section}>
                  <Text variant="labelMedium" style={styles.sectionTitle}>
                    Te deben:
                  </Text>
                  {balance.owingFrom.map((item, index) => (
                    <View key={index} style={styles.detailRow}>
                      <Text variant="bodySmall" style={styles.detailName}>
                        {item.memberName}
                      </Text>
                      <Text variant="bodySmall" style={[styles.detailAmount, { color: '#00C853' }]}>
                        {formatCurrency(item.totalAmount)}
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              {/* Botón Settle Up */}
              {(balance.totalOwed > 0 || balance.totalOweMe > 0) && onSettleUp && (
                <Button
                  mode="contained"
                  onPress={() => onSettleUp([])}
                  style={styles.settleButton}
                  labelStyle={styles.settleButtonLabel}
                >
                  Liquidar pagos
                </Button>
              )}
            </>
          )}

          {/* Estado vacío */}
          {balance.owingTo.length === 0 && balance.owingFrom.length === 0 && (
            <View style={styles.emptyState}>
              <Text variant="bodyMedium" style={styles.emptyStateText}>
                ¡Estás en paz! No hay pagos pendientes.
              </Text>
            </View>
          )}
        </Card.Content>
      </Card>
    )
  }
)

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginVertical: 16,
    borderRadius: 12,
    elevation: 2,
    backgroundColor: '#FFFFFF'
  },
  balanceSection: {
    marginBottom: 16
  },
  balanceInfo: {
    marginBottom: 16
  },
  label: {
    color: '#757575',
    marginBottom: 4
  },
  balance: {
    fontWeight: '600',
    marginBottom: 2
  },
  balanceLabel: {
    fontWeight: '500'
  },
  summaryGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between'
  },
  summaryItem: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    marginRight: 8
  },
  summaryItemRight: {
    marginRight: 0,
    marginLeft: 8
  },
  summaryLabel: {
    color: '#757575',
    marginBottom: 4
  },
  summaryAmount: {
    fontWeight: '600'
  },
  divider: {
    marginVertical: 16
  },
  section: {
    marginBottom: 16
  },
  sectionTitle: {
    color: '#1B1B1F',
    fontWeight: '600',
    marginBottom: 8
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 8,
    backgroundColor: '#FAFAFA',
    borderRadius: 6,
    marginBottom: 6
  },
  detailName: {
    flex: 1,
    fontWeight: '500'
  },
  detailAmount: {
    fontWeight: '600'
  },
  settleButton: {
    marginTop: 12
  },
  settleButtonLabel: {
    fontSize: 14,
    fontWeight: '600'
  },
  emptyState: {
    paddingVertical: 24,
    alignItems: 'center'
  },
  emptyStateText: {
    color: '#757575',
    textAlign: 'center'
  }
})

BalanceCard.displayName = 'BalanceCard'
