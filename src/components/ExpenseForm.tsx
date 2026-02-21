// src/components/ExpenseForm.tsx
/**
 * Formulario para crear/editar gastos
 * Componente complejo con validaciones y pickers
 */

import { Expense, Member } from '@/src/database/models'
import { CreateExpenseInput, UpdateExpenseInput } from '@/src/database/models/types'
import {
  ExpenseCategory,
  formatDateShort,
  getCategoryLabel
} from '@/src/utils/formatting'
import DateTimePicker from '@react-native-community/datetimepicker'
import * as ImagePicker from 'expo-image-picker'
import { File, Directory, Paths } from 'expo-file-system'
import { memo, useCallback, useMemo, useState } from 'react'
import { Image, Platform, ScrollView, StyleSheet, TouchableOpacity, View, Alert } from 'react-native'
import {
  Button,
  Divider,
  HelperText,
  Menu,
  Text,
  TextInput
} from 'react-native-paper'
import { MemberAvatar } from './MemberAvatar'

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'rent',
  'utilities',
  'internet',
  'entertainment',
  'other'
]

interface ExpenseFormProps {
  expense?: Expense
  members: Member[]
  participantIds?: string[]
  onSubmit: (data: CreateExpenseInput | UpdateExpenseInput) => Promise<void>
  onCancel: () => void
  isLoading?: boolean
}

interface FormData {
  category: string
  amount: string
  description: string
  paidById: string
  date: number
  memberIds: string[]
  receiptUri: string
}

/**
 * Componente ExpenseForm
 * Formulario para crear o editar un gasto compartido
 *
 * @param expense - Objeto Expense si es modo edición
 * @param members - Lista de miembros del household
 * @param onSubmit - Callback al guardar el formulario
 * @param onCancel - Callback al cancelar
 * @param isLoading - Mostrar indicador de carga
 */
export const ExpenseForm = memo<ExpenseFormProps>(
  ({ expense, members, participantIds, onSubmit, onCancel, isLoading = false }) => {
    const isEditMode = !!expense

    // Estado del formulario
    const [formData, setFormData] = useState<FormData>({
      category: expense?.category || 'groceries',
      amount: expense?.amount ? expense.amount.toString() : '',
      description: expense?.description || '',
      paidById: expense?.paidById || (members.length > 0 ? members[0].id : ''),
      date: expense?.date || Date.now(),
      // Si estamos editando y tenemos participantIds, usarlos; si no, usar todos los miembros
      memberIds: participantIds && participantIds.length > 0 ? participantIds : members.map(m => m.id),
      receiptUri: (expense && 'receiptUri' in expense ? expense.receiptUri : '') || ''
    })

    // Estados UI
    const [errors, setErrors] = useState<Partial<FormData>>({})
    const [categoryMenuVisible, setCategoryMenuVisible] = useState(false)
    const [paidByMenuVisible, setPaidByMenuVisible] = useState(false)
    const [showDatePicker, setShowDatePicker] = useState(false)

    // Obtener miembro seleccionado para mostrar
    const selectedPaidByMember = useMemo(
      () => members.find((m) => m.id === formData.paidById),
      [formData.paidById, members]
    )

    /**
     * Validar formulario
     */
    const validateForm = useCallback((): boolean => {
      const newErrors: Partial<FormData> = {}

      if (!formData.category) {
        newErrors.category = 'La categoría es requerida'
      }

      const amount = parseFloat(formData.amount)
      if (!formData.amount || isNaN(amount) || amount <= 0) {
        newErrors.amount = 'El monto debe ser mayor a 0'
      }

      if (!formData.paidById) {
        newErrors.paidById = 'Debe seleccionar quién pagó'
      }

      setErrors(newErrors)
      return Object.keys(newErrors).length === 0
    }, [formData])

    /**
     * Manejar cambio de categoría
     */
    const handleCategorySelect = useCallback((category: ExpenseCategory) => {
      setFormData((prev) => ({ ...prev, category }))
      setCategoryMenuVisible(false)
      // Limpiar error si existe
      if (errors.category) {
        setErrors((prev) => {
          const newErrors = { ...prev }
          delete newErrors.category
          return newErrors
        })
      }
    }, [errors.category])

    /**
     * Manejar cambio de "pagado por"
     */
    const handlePaidBySelect = useCallback((memberId: string) => {
      setFormData((prev) => ({ ...prev, paidById: memberId }))
      setPaidByMenuVisible(false)
      // Limpiar error si existe
      if (errors.paidById) {
        setErrors((prev) => {
          const newErrors = { ...prev }
          delete newErrors.paidById
          return newErrors
        })
      }
    }, [errors.paidById])

    /**
     * Manejar cambio de fecha
     */
    const handleDateChange = useCallback(
      (_event: any, selectedDate?: Date) => {
        if (Platform.OS === 'android') {
          setShowDatePicker(false)
        }

        if (selectedDate) {
          setFormData((prev) => ({
            ...prev,
            date: selectedDate.getTime()
          }))
        }
      },
      []
    )

    /**
     * Alternar selección de miembro
     */
    const handleToggleMember = useCallback((memberId: string) => {
      setFormData((prev) => {
        const memberIds = prev.memberIds.includes(memberId)
          ? prev.memberIds.filter(id => id !== memberId)
          : [...prev.memberIds, memberId]
        return { ...prev, memberIds }
      })
    }, [])

    /**
     * Manejar selección de imagen
     */
    const handlePickImage = useCallback(async () => {
      try {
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

        if (!result.canceled && result.assets[0]) {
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
            setFormData((prev) => ({ ...prev, receiptUri: receiptFile.uri }))
          } catch (error) {
            console.error('Error copying image:', error)
            Alert.alert('Error', 'No se pudo adjuntar la imagen')
          }
        }
      } catch (error) {
        console.error('Error picking image:', error)
        Alert.alert('Error', 'No se pudo adjuntar la imagen')
      }
    }, [])

    /**
     * Manejar eliminación de imagen
     */
    const handleRemoveImage = useCallback(async () => {
      try {
        if (formData.receiptUri) {
          const file = new File(formData.receiptUri)
          if (file.exists) {
            file.delete()
          }
        }
        setFormData((prev) => ({ ...prev, receiptUri: '' }))
      } catch (error) {
        console.error('Error removing image:', error)
      }
    }, [formData.receiptUri])

    /**
     * Manejar envío del formulario
     */
    const handleSubmit = useCallback(async () => {
      if (!validateForm()) {
        return
      }

      try {
        const amount = parseFloat(formData.amount)

        const data: CreateExpenseInput | UpdateExpenseInput = {
          category: formData.category,
          amount,
          description: formData.description || undefined,
          paidById: formData.paidById,
          date: formData.date,
          memberIds: formData.memberIds,
          receiptUri: formData.receiptUri || undefined
        } as any

        await onSubmit(data)
      } catch (error) {
        console.error('Error enviando formulario:', error)
      }
    }, [formData, validateForm, onSubmit])

    return (
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        {/* Título */}
        <Text variant="headlineSmall" style={styles.title}>
          {isEditMode ? 'Editar gasto' : 'Nuevo gasto'}
        </Text>

        {/* Categoría */}
        <View style={styles.section}>
          <Text variant="labelMedium" style={styles.label}>
            Categoría *
          </Text>
          <Menu
            visible={categoryMenuVisible}
            onDismiss={() => setCategoryMenuVisible(false)}
            anchor={
              <TouchableOpacity
                onPress={() => setCategoryMenuVisible(true)}
                style={[styles.menuTrigger, errors.category && styles.menuTriggerError]}
              >
                <Text variant="bodyMedium">{getCategoryLabel(formData.category)}</Text>
                <Text style={styles.menuTriggerChevron}>▼</Text>
              </TouchableOpacity>
            }
          >
            {EXPENSE_CATEGORIES.map((category) => (
              <Menu.Item
                key={category}
                onPress={() => handleCategorySelect(category)}
                title={getCategoryLabel(category)}
                style={formData.category === category && styles.menuItemSelected}
              />
            ))}
          </Menu>
          {errors.category && <HelperText type="error">{errors.category}</HelperText>}
        </View>

        {/* Monto */}
        <View style={styles.section}>
          <Text variant="labelMedium" style={styles.label}>
            Monto *
          </Text>
          <TextInput
            mode="outlined"
            placeholder="0.00"
            value={formData.amount}
            onChangeText={(text) => {
              setFormData((prev) => ({ ...prev, amount: text }))
              if (errors.amount) {
                setErrors((prev) => {
                  const newErrors = { ...prev }
                  delete newErrors.amount
                  return newErrors
                })
              }
            }}
            keyboardType="decimal-pad"
            left={<TextInput.Affix text="$" />}
            style={styles.input}
            error={!!errors.amount}
          />
          {errors.amount && <HelperText type="error">{errors.amount}</HelperText>}
        </View>

        {/* Descripción */}
        <View style={styles.section}>
          <Text variant="labelMedium" style={styles.label}>
            Descripción (opcional)
          </Text>
          <TextInput
            mode="outlined"
            placeholder="Ej: Compras en el supermercado"
            value={formData.description}
            onChangeText={(text) =>
              setFormData((prev) => ({ ...prev, description: text }))
            }
            multiline
            numberOfLines={3}
            style={styles.input}
          />
        </View>

        {/* Comprobante de imagen */}
        <View style={styles.section}>
          <Text variant="labelMedium" style={styles.label}>
            Comprobante (opcional)
          </Text>
          {formData.receiptUri ? (
            <View style={styles.receiptContainer}>
              <Image
                source={{ uri: formData.receiptUri }}
                style={styles.receiptImage}
              />
              <TouchableOpacity
                onPress={handleRemoveImage}
                style={styles.removeImageButton}
              >
                <Text style={styles.removeImageText}>✕ Eliminar</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              onPress={handlePickImage}
              style={styles.uploadButton}
            >
              <Text style={styles.uploadButtonText}>📷 Adjuntar foto</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Pagado por */}
        <View style={styles.section}>
          <Text variant="labelMedium" style={styles.label}>
            Pagado por *
          </Text>
          <Menu
            visible={paidByMenuVisible}
            onDismiss={() => setPaidByMenuVisible(false)}
            anchor={
              <TouchableOpacity
                onPress={() => setPaidByMenuVisible(true)}
                style={[styles.menuTrigger, errors.paidById && styles.menuTriggerError]}
              >
                {selectedPaidByMember ? (
                  <View style={styles.selectedMemberContainer}>
                    <MemberAvatar member={selectedPaidByMember} size="small" />
                    <Text variant="bodyMedium" style={styles.selectedMemberName}>
                      {selectedPaidByMember.name}
                    </Text>
                  </View>
                ) : (
                  <Text variant="bodyMedium">Seleccionar miembro</Text>
                )}
                <Text style={styles.menuTriggerChevron}>▼</Text>
              </TouchableOpacity>
            }
          >
            {members.map((member) => (
              <Menu.Item
                key={member.id}
                onPress={() => handlePaidBySelect(member.id)}
                title={member.name}
                style={formData.paidById === member.id && styles.menuItemSelected}
                leadingIcon={() => <MemberAvatar member={member} size="small" />}
              />
            ))}
          </Menu>
          {errors.paidById && <HelperText type="error">{errors.paidById}</HelperText>}
        </View>

        {/* Fecha */}
        <View style={styles.section}>
          <Text variant="labelMedium" style={styles.label}>
            Fecha
          </Text>
          <TouchableOpacity
            onPress={() => setShowDatePicker(true)}
            style={styles.menuTrigger}
          >
            <Text variant="bodyMedium">{formatDateShort(formData.date)}</Text>
            <Text style={styles.menuTriggerChevron}>📅</Text>
          </TouchableOpacity>

          {showDatePicker && (
            <DateTimePicker
              value={new Date(formData.date)}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={handleDateChange}
              maximumDate={new Date()}
            />
          )}
        </View>

        {/* Miembros participantes */}
        <View style={styles.section}>
          <Text variant="labelMedium" style={styles.label}>
            Miembros que comparten el gasto *
          </Text>
          <View style={styles.membersGrid}>
            {members.map((member) => (
              <TouchableOpacity
                key={member.id}
                onPress={() => handleToggleMember(member.id)}
                style={[
                  styles.memberSelectionButton,
                  formData.memberIds.includes(member.id) && styles.memberSelectionButtonActive
                ]}
              >
                <MemberAvatar member={member} size="small" />
                <Text
                  variant="bodySmall"
                  style={[
                    styles.memberSelectionText,
                    formData.memberIds.includes(member.id) && styles.memberSelectionTextActive
                  ]}
                  numberOfLines={1}
                >
                  {member.name}
                </Text>
                {formData.memberIds.includes(member.id) && (
                  <Text style={styles.memberSelectionCheckmark}>✓</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Divider */}
        <Divider style={styles.divider} />

        {/* Botones de acción */}
        <View style={styles.buttonContainer}>
          <Button
            mode="outlined"
            onPress={onCancel}
            style={styles.button}
            disabled={isLoading}
          >
            Cancelar
          </Button>
          <Button
            mode="contained"
            onPress={handleSubmit}
            style={styles.button}
            disabled={isLoading}
            loading={isLoading}
          >
            {isEditMode ? 'Actualizar' : 'Crear'}
          </Button>
        </View>
      </ScrollView>
    )
  }
)

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF'
  },
  title: {
    fontWeight: '600',
    marginBottom: 24,
    color: '#1B1B1F'
  },
  section: {
    marginBottom: 20
  },
  label: {
    color: '#1B1B1F',
    fontWeight: '500',
    marginBottom: 8
  },
  input: {
    backgroundColor: '#FFFFFF'
  },
  menuTrigger: {
    borderWidth: 1,
    borderColor: '#BDBDBD',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  menuTriggerError: {
    borderColor: '#B00020'
  },
  menuTriggerChevron: {
    fontSize: 12,
    color: '#757575'
  },
  menuItemSelected: {
    backgroundColor: '#F5F5F5'
  },
  selectedMemberContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1
  },
  selectedMemberName: {
    marginLeft: 8,
    fontWeight: '500'
  },
  divider: {
    marginVertical: 24
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24
  },
  button: {
    flex: 1
  },
  membersGrid: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap'
  },
  memberSelectionButton: {
    flexBasis: '48%',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#BDBDBD',
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    position: 'relative'
  },
  memberSelectionButtonActive: {
    backgroundColor: '#E8E0FF',
    borderColor: '#6200EE'
  },
  memberSelectionText: {
    fontSize: 12,
    color: '#757575',
    marginTop: 8
  },
  memberSelectionTextActive: {
    color: '#6200EE',
    fontWeight: '500'
  },
  memberSelectionCheckmark: {
    position: 'absolute',
    top: 8,
    right: 8,
    fontSize: 16,
    color: '#6200EE',
    fontWeight: '600'
  },
  receiptContainer: {
    position: 'relative'
  },
  receiptImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginBottom: 8
  },
  removeImageButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: '#B00020',
    borderRadius: 8,
    alignItems: 'center'
  },
  removeImageText: {
    color: '#FFFFFF',
    fontWeight: '600'
  },
  uploadButton: {
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderWidth: 2,
    borderColor: '#6200EE',
    borderStyle: 'dashed',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F5F5F5'
  },
  uploadButtonText: {
    fontSize: 16,
    color: '#6200EE',
    fontWeight: '600'
  }
})

ExpenseForm.displayName = 'ExpenseForm'
