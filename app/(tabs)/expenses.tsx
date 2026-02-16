// app/(tabs)/expenses.tsx
/**
 * Expenses Screen
 * Lista completa de gastos con opciones de filtrado y búsqueda
 */

import { EmptyState, ExpenseCard } from '@/src/components'
import { Expense, useExpenseStore, useHouseholdStore, useMemberStore } from '@/src/store'
import { formatCurrency, getCategoryLabel, type ExpenseCategory } from '@/src/utils/formatting'
import { useRouter } from 'expo-router'
import { useCallback, useMemo, useState } from 'react'
import { Alert, FlatList, StyleSheet, View } from 'react-native'
import { Button, Card, Chip, Divider, FAB, Menu, Text } from 'react-native-paper'

const CATEGORIES: ExpenseCategory[] = [
  'rent',
  'utilities',
  'groceries',
  'cleaning',
  'internet',
  'entertainment',
  'transportation',
  'healthcare',
  'other'
]

interface ExpensesScreenProps {
  expenses: Expense[]
  members: any[]
  currentHousehold: any
}

function ExpensesScreenContent({ expenses, members, currentHousehold }: ExpensesScreenProps) {
  const router = useRouter()
  const { deleteExpense } = useExpenseStore()

  // Filter states
  const [selectedCategory, setSelectedCategory] = useState<ExpenseCategory | null>(null)
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null)
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc')
  const [sortByMenuVisible, setSortByMenuVisible] = useState(false)
  const [filterByMenuVisible, setFilterByMenuVisible] = useState(false)

  // Manejadores para editar y eliminar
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

  // Filter and sort expenses
  const filteredExpenses = useMemo(() => {
    if (!expenses || !Array.isArray(expenses)) return []

    let filtered = [...expenses]

    // Filter by category
    if (selectedCategory) {
      filtered = filtered.filter((e) => e.category === selectedCategory)
    }

    // Filter by member who paid
    if (selectedMemberId) {
      filtered = filtered.filter((e) => e.paidById === selectedMemberId)
    }

    // Sort by date
    filtered.sort((a, b) => {
      const dateA = a.date || 0
      const dateB = b.date || 0
      return sortOrder === 'desc' ? dateB - dateA : dateA - dateB
    })

    return filtered
  }, [expenses, selectedCategory, selectedMemberId, sortOrder])

  // Calculate totals
  const totals = useMemo(() => {
    const categoryTotals: Record<ExpenseCategory, number> = {
      rent: 0,
      utilities: 0,
      groceries: 0,
      cleaning: 0,
      internet: 0,
      entertainment: 0,
      transportation: 0,
      healthcare: 0,
      other: 0
    }

    let grandTotal = 0

    filteredExpenses.forEach((expense) => {
      const category = expense.category as ExpenseCategory
      if (categoryTotals[category] !== undefined) {
        categoryTotals[category] += expense.amount
      }
      grandTotal += expense.amount
    })

    return { categoryTotals, grandTotal }
  }, [filteredExpenses])

  const handleAddExpense = useCallback(() => {
    router.push('/add-expense')
  }, [router])

  const handleClearFilters = useCallback(() => {
    setSelectedCategory(null)
    setSelectedMemberId(null)
  }, [])

  const hasActiveFilters = selectedCategory || selectedMemberId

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

  // Renderizar el contenido del header
  const renderListHeader = () => (
    <>
      {/* Header with filter/sort controls */}
      <View style={styles.headerControls}>
        <Menu
          visible={filterByMenuVisible}
          onDismiss={() => setFilterByMenuVisible(false)}
          anchor={
            <Button
              mode={hasActiveFilters ? 'contained' : 'outlined'}
              icon="filter"
              onPress={() => setFilterByMenuVisible(true)}
              style={styles.controlButton}
              contentStyle={styles.buttonContent}
            >
              Filtrar
            </Button>
          }
        >
          <Menu.Item
            title="Categoría"
            style={styles.menuHeader}
            disabled
          />
          {CATEGORIES.map((cat) => (
            <Menu.Item
              key={cat}
              title={getCategoryLabel(cat)}
              onPress={() => {
                setSelectedCategory(cat === selectedCategory ? null : cat)
                setFilterByMenuVisible(false)
              }}
              style={selectedCategory === cat && styles.menuItemSelected}
            />
          ))}
          <Divider style={styles.menuDivider} />
          <Menu.Item
            title="Miembro"
            style={styles.menuHeader}
            disabled
          />
          {members?.map((member: any) => (
            <Menu.Item
              key={member.id}
              title={member.name}
              onPress={() => {
                setSelectedMemberId(member.id === selectedMemberId ? null : member.id)
                setFilterByMenuVisible(false)
              }}
              style={selectedMemberId === member.id && styles.menuItemSelected}
            />
          ))}
        </Menu>

        <Menu
          visible={sortByMenuVisible}
          onDismiss={() => setSortByMenuVisible(false)}
          anchor={
            <Button
              mode="outlined"
              icon="sort"
              onPress={() => setSortByMenuVisible(true)}
              style={styles.controlButton}
              contentStyle={styles.buttonContent}
            >
              Ordenar
            </Button>
          }
        >
          <Menu.Item
            title="Más Recientes"
            onPress={() => {
              setSortOrder('desc')
              setSortByMenuVisible(false)
            }}
            style={sortOrder === 'desc' && styles.menuItemSelected}
          />
          <Menu.Item
            title="Más Antiguos"
            onPress={() => {
              setSortOrder('asc')
              setSortByMenuVisible(false)
            }}
            style={sortOrder === 'asc' && styles.menuItemSelected}
          />
        </Menu>

        {hasActiveFilters && (
          <Button
            mode="text"
            icon="close"
            onPress={handleClearFilters}
            contentStyle={styles.buttonContent}
          >
            Limpiar
          </Button>
        )}
      </View>

      {/* Active filters display */}
      {hasActiveFilters && (
        <View style={styles.activeFiltersContainer}>
          {selectedCategory && (
            <Chip
              icon="close"
              onClose={() => setSelectedCategory(null)}
              style={styles.filterChip}
            >
              {getCategoryLabel(selectedCategory)}
            </Chip>
          )}
          {selectedMemberId && members && (
            <Chip
              icon="close"
              onClose={() => setSelectedMemberId(null)}
              style={styles.filterChip}
            >
              {members?.find((m: any) => m.id === selectedMemberId)?.name}
            </Chip>
          )}
        </View>
      )}

      {/* Summary Card */}
      {filteredExpenses.length > 0 && (
        <Card style={styles.summaryCard}>
          <Card.Content>
            <View style={styles.summaryRow}>
              <View>
                <Text variant="labelSmall" style={styles.summaryLabel}>
                  Total ({filteredExpenses.length})
                </Text>
                <Text variant="headlineSmall" style={styles.summaryTotal}>
                  {formatCurrency(totals.grandTotal)}
                </Text>
              </View>
              <View style={styles.summaryCategoryBreakdown}>
                {Object.entries(totals.categoryTotals)
                  .filter(([, amount]) => amount > 0)
                  .slice(0, 3)
                  .map(([category, amount]) => (
                    <View key={category} style={styles.categoryBreakdownItem}>
                      <Text variant="labelSmall" style={styles.categoryLabel}>
                        {getCategoryLabel(category as ExpenseCategory)[0]}
                      </Text>
                      <Text variant="bodySmall" style={styles.categoryAmount}>
                        {formatCurrency(amount)}
                      </Text>
                    </View>
                  ))}
              </View>
            </View>
          </Card.Content>
        </Card>
      )}
    </>
  )

  // Si no hay gastos, mostrar empty state
  if (filteredExpenses.length === 0) {
    return (
      <View style={styles.container}>
        {renderListHeader()}
        <View style={styles.emptyStateContainer}>
          <EmptyState
            icon="shopping-cart"
            title="Sin Gastos"
            description={
              hasActiveFilters
                ? 'No hay gastos que coincidan con los filtros seleccionados.'
                : 'Aún no hay gastos registrados en este household.'
            }
            actionLabel="Registrar Gasto"
            onAction={handleAddExpense}
          />
        </View>
        <FAB
          icon="plus"
          style={styles.fab}
          onPress={handleAddExpense}
          color="#FFFFFF"
          label="Gasto"
        />
      </View>
    )
  }

  return (
    <>
      <FlatList
        style={styles.container}
        data={filteredExpenses}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderListHeader}
        renderItem={({ item }) => {
          // Obtener el miembro que pagó
          const paidByMember = members.find(m => m.id === item.paidById)
          const enrichedExpense = {
            ...item,
            paidBy: paidByMember
          }

          return (
            <View style={styles.expenseItemContainer}>
              <ExpenseCard
                expense={enrichedExpense as any}
                showActions={true}
                onPress={() => router.push(`/expense-detail/${item.id}`)}
                onEdit={() => handleEditExpense(item.id)}
                onDelete={() => handleDeleteExpense(item.id)}
              />
            </View>
          )
        }}
        contentContainerStyle={styles.listContent}
      />

      {/* Floating Action Button */}
      <FAB
        icon="plus"
        style={styles.fab}
        onPress={handleAddExpense}
        color="#FFFFFF"
        label="Gasto"
      />
    </>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA'
  },
  headerControls: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE'
  },
  controlButton: {
    flex: 1
  },
  buttonContent: {
    height: 40
  },
  menuHeader: {
    backgroundColor: '#F5F5F5',
    opacity: 0.7
  },
  menuItemSelected: {
    backgroundColor: '#F5F5F5'
  },
  menuDivider: {
    marginVertical: 4
  },
  activeFiltersContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
    flexWrap: 'wrap'
  },
  filterChip: {
    backgroundColor: '#E8E0FF',
    borderColor: '#6200EE'
  },
  summaryCard: {
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 12,
    backgroundColor: '#FFFFFF',
    elevation: 1
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  summaryLabel: {
    color: '#757575',
    marginBottom: 4
  },
  summaryTotal: {
    fontWeight: '600',
    color: '#1B1B1F'
  },
  summaryCategoryBreakdown: {
    flexDirection: 'row',
    gap: 12
  },
  categoryBreakdownItem: {
    alignItems: 'center'
  },
  categoryLabel: {
    color: '#757575',
    fontWeight: '500',
    marginBottom: 2
  },
  categoryAmount: {
    fontWeight: '600',
    color: '#1B1B1F'
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 100
  },
  expenseItemContainer: {
    marginBottom: 8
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

// Main wrapper que usa los stores
export default function ExpensesScreen() {
  const { currentHousehold } = useHouseholdStore()
  const { expenses: allExpenses } = useExpenseStore()
  const { members: allMembers } = useMemberStore()

  // Filtrar gastos y miembros del household actual
  const expenses = useMemo(() => {
    if (!currentHousehold) return []
    return allExpenses.filter(e => e.householdId === currentHousehold.id)
  }, [currentHousehold, allExpenses])

  const members = useMemo(() => {
    if (!currentHousehold) return []
    return allMembers.filter(m => m.householdId === currentHousehold.id)
  }, [currentHousehold, allMembers])

  return <ExpensesScreenContent expenses={expenses} members={members} currentHousehold={currentHousehold} />
}
