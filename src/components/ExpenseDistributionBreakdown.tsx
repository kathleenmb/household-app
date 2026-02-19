/**
 * Desglose de distribución de gasto
 * Muestra cuánto debe pagar cada persona por un gasto específico
 */

import { Member } from '@/src/database/models'
import { distributeExpense, DistributionModel } from '@/src/utils/expenseDistribution'
import { formatCurrency } from '@/src/utils/formatting'
import { memo, useMemo } from 'react'
import { FlatList, StyleSheet, View } from 'react-native'
import { Card, Chip, Divider, Text } from 'react-native-paper'
import { MemberAvatar } from './MemberAvatar'

interface ExpenseDistributionBreakdownProps {
  amount: number
  paidById: string
  members: Member[]
  distributionModel: DistributionModel
}

/**
 * Componente ExpenseDistributionBreakdown
 * Muestra el desglose de quién debe pagar cuánto
 *
 * @param amount - Monto total del gasto
 * @param paidById - ID del miembro que pagó
 * @param members - Lista de miembros participantes
 * @param distributionModel - Modelo de distribución usado
 */
export const ExpenseDistributionBreakdown = memo<ExpenseDistributionBreakdownProps>(
  ({ amount, paidById, members, distributionModel }) => {
    const distribution = useMemo(() => {
      return distributeExpense(distributionModel, amount, members)
    }, [amount, members, distributionModel])

    const paidByMember = useMemo(() => {
      return members.find(m => m.id === paidById)
    }, [members, paidById])

    const getDistributionLabel = () => {
      switch (distributionModel) {
        case 'equal':
          return 'Partes Iguales'
        case 'proportional':
          return 'Proporcional al Ingreso'
        case 'mixed':
          return 'Mixto (80% igual + 20% proporcional)'
        default:
          return 'Distribución'
      }
    }

    return (
      <Card style={styles.card}>
        <Card.Content>
          {/* Header */}
          <View style={styles.header}>
            <Text variant="labelSmall" style={styles.label}>
              Distribución
            </Text>
          </View>

          {/* Model Chip */}
          <View style={styles.chipContainer}>
            <Chip
              style={styles.modelChip}
              textStyle={styles.chipText}
            >
              {getDistributionLabel()}
            </Chip>
          </View>

          <Divider style={styles.divider} />

          {/* Monto total */}
          <View style={styles.totalSection}>
            <Text variant="bodySmall" style={styles.totalLabel}>
              Total
            </Text>
            <Text variant="headlineSmall" style={styles.totalAmount}>
              {formatCurrency(amount)}
            </Text>
          </View>

          <Divider style={styles.divider} />

          {/* Desglose por persona */}
          <Text variant="labelSmall" style={styles.breakdownTitle}>
            Cada persona debe:
          </Text>

          <FlatList
            data={distribution}
            keyExtractor={(item) => item.memberId}
            scrollEnabled={false}
            renderItem={({ item }) => {
              const member = members.find(m => m.id === item.memberId)
              const isPaidBy = item.memberId === paidById
              const percentage = ((item.share / amount) * 100).toFixed(0)

              return (
                <View style={styles.personRow}>
                  {member && (
                    <MemberAvatar
                      member={member as any}
                      size="small"
                      showName={false}
                    />
                  )}
                  <View style={styles.personInfo}>
                    <Text variant="bodySmall" style={styles.personName}>
                      {item.memberName}
                    </Text>
                    <Text variant="labelSmall" style={styles.personPercentage}>
                      {percentage}%
                    </Text>
                  </View>
                  <Text
                    variant="bodySmall"
                    style={[
                      styles.personAmount,
                      isPaidBy && styles.paidByAmount
                    ]}
                  >
                    {isPaidBy ? 'Pagó' : formatCurrency(item.share)}
                  </Text>
                </View>
              )
            }}
          />
        </Card.Content>
      </Card>
    )
  }
)

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    elevation: 1,
    marginHorizontal: 16,
    marginVertical: 12,
    borderRadius: 8
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12
  },
  label: {
    color: '#757575',
    fontWeight: '500'
  },
  chipContainer: {
    alignItems: 'center',
    marginVertical: 12
  },
  modelChip: {
    backgroundColor: '#E8E8FF',
    paddingVertical: 5
  },
  chipText: {
    fontSize: 9,
    fontWeight: '600',
    color: '#6200EE'
  },
  divider: {
    marginVertical: 12
  },
  totalSection: {
    alignItems: 'center',
    paddingVertical: 8
  },
  totalLabel: {
    color: '#757575',
    marginBottom: 4
  },
  totalAmount: {
    fontWeight: '600',
    color: '#1B1B1F'
  },
  breakdownTitle: {
    color: '#1B1B1F',
    fontWeight: '600',
    marginTop: 4,
    marginBottom: 12
  },
  personRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    backgroundColor: '#FAFAFA',
    borderRadius: 6,
    marginBottom: 8
  },
  personInfo: {
    flex: 1,
    marginLeft: 10
  },
  personName: {
    fontWeight: '500',
    color: '#1B1B1F',
    marginBottom: 2
  },
  personPercentage: {
    color: '#BDBDBD',
    fontSize: 12
  },
  personAmount: {
    fontWeight: '600',
    color: '#1B1B1F',
    textAlign: 'right',
    minWidth: 80
  },
  paidByAmount: {
    color: '#00C853'
  }
})

ExpenseDistributionBreakdown.displayName = 'ExpenseDistributionBreakdown'
