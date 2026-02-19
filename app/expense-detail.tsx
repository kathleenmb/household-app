// app/expense-detail.tsx
/**
 * Expense Detail Screen
 * Muestra detalles de un gasto y opciones de edición/eliminación
 */

import { CategoryIcon, EmptyState, ExpenseDistributionBreakdown, MemberAvatar } from '@/src/components'
import { useExpenses } from '@/src/hooks/useExpenses'
import { useHousehold } from '@/src/hooks/useHousehold'
import { useMembers } from '@/src/hooks/useMembers'
import { useMemberStore } from '@/src/store/memberStore'
import {
  formatCurrency,
  formatDateFull,
  getCategoryLabel
} from '@/src/utils/formatting'
import { useLocalSearchParams, useRouter } from 'expo-router'
import * as ImagePicker from 'expo-image-picker'
import { File, Directory, Paths } from 'expo-file-system'
import { useCallback, useMemo, useState } from 'react'
import { Alert, ScrollView, StyleSheet, View, Image, Modal, TouchableOpacity } from 'react-native'
import { Button, Card, FAB, Text } from 'react-native-paper'
import { SafeAreaView } from 'react-native-safe-area-context'

export default function ExpenseDetailScreen() {
  const router = useRouter()
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { currentHousehold } = useHousehold()
  const { currentMember } = useMemberStore()
  const { members } = useMembers(currentHousehold?.id ?? null)
  const { expenses, deleteExpense, updateExpense } = useExpenses(currentHousehold?.id ?? null)
  const [showImageModal, setShowImageModal] = useState(false)
  const [isAddingReceipt, setIsAddingReceipt] = useState(false)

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

  // Check if current user is the one who paid
  const isPaidByCurrentMember = useMemo(
    () => currentMember && expense && currentMember.id === expense.paidById,
    [currentMember, expense]
  )

  // Handle adding receipt
  const handleAddReceipt = useCallback(async () => {
    try {
      setIsAddingReceipt(true)
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync()
      if (!permission.granted) {
        Alert.alert('Permiso denegado', 'Necesitamos acceso a tu galería para adjuntar fotos')
        return
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7
      })

      if (!result.canceled && result.assets[0] && expense && id) {
        const imageUri = result.assets[0].uri
        try {
          // Crear directorio si no existe
          const receiptsDirPath = new Directory(Paths.cache, 'receipts')
          if (!receiptsDirPath.exists) {
            receiptsDirPath.create()
          }

          // Copiar imagen a directorio persistente
          const fileName = `receipt_${Date.now()}.jpg`
          const receiptFile = new File(receiptsDirPath, fileName)
          const sourceFile = new File(imageUri)

          sourceFile.copy(receiptFile)

          // Actualizar gasto con receiptUri
          await updateExpense(id as string, { receiptUri: receiptFile.uri })
          Alert.alert('Éxito', 'Comprobante adjuntado correctamente')
        } catch (error) {
          console.error('Error adding receipt:', error)
          Alert.alert('Error', 'No se pudo adjuntar el comprobante')
        } finally {
          setIsAddingReceipt(false)
        }
      }
    } catch (error) {
      console.error('Error adding receipt:', error)
      Alert.alert('Error', 'No se pudo adjuntar el comprobante')
    } finally {
      setIsAddingReceipt(false)
    }
  }, [expense, id, updateExpense])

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

        {/* Receipt Card */}
        {expense && 'receiptUri' in expense && expense.receiptUri ? (
          <Card style={styles.infoCard}>
            <Card.Content>
              <Text variant="labelSmall" style={styles.sectionLabel}>
                Comprobante
              </Text>
              <TouchableOpacity onPress={() => setShowImageModal(true)}>
                <Image
                  source={{ uri: expense.receiptUri }}
                  style={styles.receiptThumbnail}
                />
              </TouchableOpacity>
              <Text variant="labelSmall" style={styles.tapToViewText}>
                Toca para ver en pantalla completa
              </Text>
            </Card.Content>
          </Card>
        ) : isPaidByCurrentMember ? (
          <Card style={styles.infoCard}>
            <Card.Content>
              <Text variant="labelSmall" style={styles.sectionLabel}>
                Comprobante
              </Text>
              <Button
                mode="outlined"
                onPress={handleAddReceipt}
                disabled={isAddingReceipt}
                loading={isAddingReceipt}
              >
                📷 Adjuntar comprobante
              </Button>
            </Card.Content>
          </Card>
        ) : null}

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

      {/* Image Modal */}
      <Modal
        visible={showImageModal}
        transparent={true}
        onRequestClose={() => setShowImageModal(false)}
      >
        <View style={styles.modalContainer}>
          <TouchableOpacity
            style={styles.modalBackground}
            onPress={() => setShowImageModal(false)}
          />
          <View style={styles.modalContent}>
            {expense && 'receiptUri' in expense && expense.receiptUri && (
              <Image
                source={{ uri: expense.receiptUri }}
                style={styles.fullscreenImage}
              />
            )}
            <Button
              mode="outlined"
              onPress={() => setShowImageModal(false)}
              style={styles.closeModalButton}
            >
              Cerrar
            </Button>
          </View>
        </View>
      </Modal>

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
  },
  receiptThumbnail: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginVertical: 12
  },
  tapToViewText: {
    color: '#757575',
    marginTop: 8,
    textAlign: 'center'
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.8)'
  },
  modalBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0
  },
  modalContent: {
    width: '90%',
    alignItems: 'center',
    gap: 16,
    zIndex: 1
  },
  fullscreenImage: {
    width: '100%',
    height: 600,
    borderRadius: 12,
    resizeMode: 'contain'
  },
  closeModalButton: {
    borderColor: '#FFFFFF',
    width: '100%'
  }
})
