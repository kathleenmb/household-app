// src/components/ExpenseCard.tsx
/**
 * Tarjeta de gasto
 * Muestra resumen de un gasto en una lista
 */

import React, { memo, useCallback, useMemo } from 'react'
import { View, StyleSheet, TouchableOpacity } from 'react-native'
import { Card, Text, Chip, Menu, Button, Dialog, Portal } from 'react-native-paper'
import { MoreVertical, Trash2, Edit } from 'lucide-react-native'
import { Expense, Member } from '@/src/database/models'
import {
  formatCurrency,
  formatDate,
  getCategoryLabel,
  getStatusColor,
  getStatusLabel,
  truncateText
} from '@/src/utils/formatting'
import { CategoryIcon } from './CategoryIcon'
import { MemberAvatar } from './MemberAvatar'

interface ExpenseCardProps {
  expense: Expense & { paidBy?: Member }
  onPress?: () => void
  onEdit?: () => void
  onDelete?: () => void
  showActions?: boolean
}

/**
 * Componente ExpenseCard
 * Muestra un gasto de forma compacta con opciones de editar/eliminar
 *
 * @param expense - Objeto Expense con datos del gasto
 * @param onPress - Callback cuando se toca la tarjeta
 * @param onEdit - Callback para editar el gasto
 * @param onDelete - Callback para eliminar el gasto
 * @param showActions - Mostrar botones de acciones
 */
export const ExpenseCard = memo<ExpenseCardProps>(
  ({ expense, onPress, onEdit, onDelete, showActions = true }) => {
    const [menuVisible, setMenuVisible] = React.useState(false)
    const [deleteDialogVisible, setDeleteDialogVisible] = React.useState(false)

    const statusColor = useMemo(() => getStatusColor(expense.status), [expense.status])
    const categoryLabel = useMemo(() => getCategoryLabel(expense.category), [expense.category])
    const statusLabel = useMemo(() => getStatusLabel(expense.status), [expense.status])

    const handleEditPress = useCallback(() => {
      setMenuVisible(false)
      onEdit?.()
    }, [onEdit])

    const handleDeletePress = useCallback(() => {
      setMenuVisible(false)
      setDeleteDialogVisible(true)
    }, [])

    const handleConfirmDelete = useCallback(() => {
      setDeleteDialogVisible(false)
      onDelete?.()
    }, [onDelete])

    // Obtener información del miembro que pagó
    const paidByName = useMemo(() => {
      if ((expense as any).paidBy?.name) {
        return (expense as any).paidBy.name
      }
      return 'Desconocido'
    }, [expense])

    return (
      <>
        <Card style={styles.card} onPress={onPress}>
          <Card.Content>
            {/* Header: Categoría y Monto */}
            <View style={styles.header}>
              <View style={styles.categorySection}>
                <View style={styles.iconWrapper}>
                  <CategoryIcon category={expense.category} size={24} color="#6200EE" />
                </View>
                <View style={styles.categoryInfo}>
                  <Text variant="labelLarge">{categoryLabel}</Text>
                  {expense.description && (
                    <Text variant="bodySmall" style={styles.description} numberOfLines={1}>
                      {truncateText(expense.description, 40)}
                    </Text>
                  )}
                </View>
              </View>

              {/* Monto */}
              <View style={styles.amountSection}>
                <Text variant="headlineSmall" style={styles.amount}>
                  {formatCurrency(expense.amount)}
                </Text>

                {/* Menu de acciones */}
                {showActions && (onEdit || onDelete) && (
                  <Menu
                    visible={menuVisible}
                    onDismiss={() => setMenuVisible(false)}
                    anchor={
                      <TouchableOpacity
                        onPress={() => setMenuVisible(true)}
                        style={styles.menuButton}
                      >
                        <MoreVertical size={20} color="#6200EE" />
                      </TouchableOpacity>
                    }
                  >
                    {onEdit && (
                      <Menu.Item
                        onPress={handleEditPress}
                        title="Editar"
                        leadingIcon={() => <Edit size={18} color="#6200EE" />}
                      />
                    )}
                    {onDelete && (
                      <Menu.Item
                        onPress={handleDeletePress}
                        title="Eliminar"
                        leadingIcon={() => <Trash2 size={18} color="#B00020" />}
                        titleStyle={{ color: '#B00020' }}
                      />
                    )}
                  </Menu>
                )}
              </View>
            </View>

            {/* Footer: Pagador, Fecha, Status */}
            <View style={styles.footer}>
              {/* Primera fila: Pagador y Status */}
              <View style={styles.footerTopRow}>
                <View style={styles.paidBySection}>
                  {(expense as any).paidBy ? (
                    <MemberAvatar
                      member={(expense as any).paidBy}
                      size="small"
                      showName={false}
                    />
                  ) : (
                    <View style={styles.placeholderAvatar}>
                      <Text variant="labelSmall">?</Text>
                    </View>
                  )}
                  <View style={styles.paidByInfo}>
                    <Text variant="labelSmall">Pagado por</Text>
                    <Text variant="bodySmall" style={styles.paidByName}>
                      {paidByName}
                    </Text>
                  </View>
                </View>

                <Chip
                  mode="outlined"
                  style={[styles.statusChip, { backgroundColor: statusColor + '20' }]}
                  textStyle={{ color: statusColor, fontSize: 12 }}
                >
                  {statusLabel}
                </Chip>
              </View>

              {/* Segunda fila: Fecha */}
              <Text variant="bodySmall" style={styles.date}>
                {formatDate(expense.date)}
              </Text>
            </View>
          </Card.Content>
        </Card>

        {/* Dialog de confirmación para eliminar */}
        <Portal>
          <Dialog visible={deleteDialogVisible} onDismiss={() => setDeleteDialogVisible(false)}>
            <Dialog.Title>Eliminar gasto</Dialog.Title>
            <Dialog.Content>
              <Text variant="bodyMedium">
                ¿Estás seguro de que deseas eliminar este gasto? Esta acción no se puede deshacer.
              </Text>
            </Dialog.Content>
            <Dialog.Actions>
              <Button onPress={() => setDeleteDialogVisible(false)}>Cancelar</Button>
              <Button
                onPress={handleConfirmDelete}
                textColor="#B00020"
                labelStyle={{ fontWeight: '600' }}
              >
                Eliminar
              </Button>
            </Dialog.Actions>
          </Dialog>
        </Portal>
      </>
    )
  }
)

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 12,
    elevation: 2,
    backgroundColor: '#FFFFFF'
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16
  },
  categorySection: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8
  },
  iconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12
  },
  categoryInfo: {
    flex: 1
  },
  description: {
    color: '#757575',
    marginTop: 4
  },
  amountSection: {
    alignItems: 'flex-end'
  },
  amount: {
    fontWeight: '600',
    color: '#1B1B1F',
    marginBottom: 8
  },
  menuButton: {
    padding: 8,
    marginRight: -8
  },
  footer: {
    flexDirection: 'column',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#EEEEEE',
    gap: 8
  },
  footerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  paidBySection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1
  },
  placeholderAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E0E0E0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8
  },
  paidByInfo: {
    marginLeft: 8
  },
  paidByName: {
    fontWeight: '500',
    color: '#1B1B1F'
  },
  date: {
    color: '#757575',
    fontSize: 12
  },
  statusChip: {
    borderColor: '#E0E0E0',
    minHeight: 32
  }
})

ExpenseCard.displayName = 'ExpenseCard'
