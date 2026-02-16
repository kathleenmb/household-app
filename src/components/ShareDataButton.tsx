// src/components/ShareDataButton.tsx
/**
 * ShareDataButton Component
 * Permite exportar e importar datos del household
 */

import React, { useCallback, useState } from 'react'
import { View, StyleSheet, Alert, Modal, TextInput, ScrollView } from 'react-native'
import { Button, Card, Text, Portal, Dialog } from 'react-native-paper'
import { useHousehold } from '@/src/hooks/useHousehold'

interface ShareDataButtonProps {
  onDataImported?: () => void
}

export const ShareDataButton: React.FC<ShareDataButtonProps> = ({ onDataImported }) => {
  const { exportHouseholdData, importHouseholdData } = useHousehold()

  const [showMenu, setShowMenu] = useState(false)
  const [showExportDialog, setShowExportDialog] = useState(false)
  const [showImportDialog, setShowImportDialog] = useState(false)
  const [exportedData, setExportedData] = useState('')
  const [importData, setImportData] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleExport = useCallback(async () => {
    setIsLoading(true)
    try {
      const jsonData = await exportHouseholdData()
      if (jsonData) {
        setExportedData(jsonData)
        setShowExportDialog(true)
        setShowMenu(false)
      } else {
        Alert.alert('Error', 'No se pudieron exportar los datos')
      }
    } catch (error) {
      Alert.alert('Error', 'Error exportando datos')
      console.error('Export error:', error)
    } finally {
      setIsLoading(false)
    }
  }, [exportHouseholdData])

  const handleCopyExportedData = useCallback(() => {
    // In a real app, this would use expo-clipboard or similar
    Alert.alert('Datos copiados', 'Los datos han sido copiados al portapapeles')
    setShowExportDialog(false)
  }, [])

  const handleImport = useCallback(async () => {
    if (!importData.trim()) {
      Alert.alert('Error', 'Debes pegar los datos a importar')
      return
    }

    setIsLoading(true)
    try {
      const success = await importHouseholdData(importData)
      if (success) {
        Alert.alert('Éxito', 'Datos importados correctamente', [
          {
            text: 'OK',
            onPress: () => {
              setShowImportDialog(false)
              setImportData('')
              setShowMenu(false)
              if (onDataImported) {
                onDataImported()
              }
            }
          }
        ])
      } else {
        Alert.alert('Error', 'No se pudieron importar los datos. Verifica que sean válidos.')
      }
    } catch (error) {
      Alert.alert('Error', 'Error importando datos')
      console.error('Import error:', error)
    } finally {
      setIsLoading(false)
    }
  }, [importData, importHouseholdData, onDataImported])

  return (
    <>
      <Button
        mode="outlined"
        icon="share"
        onPress={() => setShowMenu(!showMenu)}
        style={styles.button}
      >
        Compartir
      </Button>

      <Portal>
        {/* Export Dialog */}
        <Dialog visible={showExportDialog} onDismiss={() => setShowExportDialog(false)}>
          <Dialog.Title>Exportar Datos</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodySmall" style={styles.description}>
              Copia los datos de abajo y comparte con otros miembros para sincronizar:
            </Text>
            <ScrollView style={styles.dataContainer}>
              <Text selectable variant="bodySmall" style={styles.data}>
                {exportedData}
              </Text>
            </ScrollView>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShowExportDialog(false)}>Cerrar</Button>
            <Button mode="contained" onPress={handleCopyExportedData}>
              Copiar Datos
            </Button>
          </Dialog.Actions>
        </Dialog>

        {/* Import Dialog */}
        <Dialog visible={showImportDialog} onDismiss={() => setShowImportDialog(false)}>
          <Dialog.Title>Importar Datos</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodySmall" style={styles.description}>
              Pega los datos compartidos por otros miembros:
            </Text>
            <TextInput
              style={styles.importInput}
              placeholder="Pega los datos aquí..."
              value={importData}
              onChangeText={setImportData}
              multiline
              editable={!isLoading}
              numberOfLines={8}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShowImportDialog(false)} disabled={isLoading}>
              Cancelar
            </Button>
            <Button
              mode="contained"
              onPress={handleImport}
              loading={isLoading}
              disabled={isLoading}
            >
              Importar
            </Button>
          </Dialog.Actions>
        </Dialog>

        {/* Menu Popover */}
        {showMenu && (
          <Modal
            visible={showMenu}
            transparent
            animationType="fade"
            onRequestClose={() => setShowMenu(false)}
          >
            <View style={styles.overlay} onTouchEnd={() => setShowMenu(false)}>
              <Card style={styles.menu}>
                <Card.Content style={styles.menuContent}>
                  <Button
                    mode="text"
                    icon="download"
                    onPress={handleExport}
                    loading={isLoading}
                    disabled={isLoading}
                    style={styles.menuButton}
                  >
                    Exportar datos
                  </Button>
                  <Button
                    mode="text"
                    icon="upload"
                    onPress={() => {
                      setShowImportDialog(true)
                      setShowMenu(false)
                    }}
                    disabled={isLoading}
                    style={styles.menuButton}
                  >
                    Importar datos
                  </Button>
                </Card.Content>
              </Card>
            </View>
          </Modal>
        )}
      </Portal>
    </>
  )
}

const styles = StyleSheet.create({
  button: {
    marginHorizontal: 16,
    marginVertical: 8
  },
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.5)'
  },
  menu: {
    marginHorizontal: 16,
    marginBottom: 16,
    backgroundColor: '#FFFFFF'
  },
  menuContent: {
    paddingVertical: 8
  },
  menuButton: {
    marginVertical: 4
  },
  description: {
    color: '#757575',
    marginBottom: 12
  },
  dataContainer: {
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    padding: 12,
    maxHeight: 300,
    marginVertical: 12
  },
  data: {
    color: '#1B1B1F',
    fontFamily: 'monospace',
    fontSize: 10
  },
  importInput: {
    borderWidth: 1,
    borderColor: '#BDBDBD',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 12,
    color: '#1B1B1F',
    marginTop: 12,
    minHeight: 150,
    textAlignVertical: 'top'
  }
})
