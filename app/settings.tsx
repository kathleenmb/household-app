// app/settings.tsx
/**
 * Settings Screen
 * Configuración de la aplicación y cuenta
 */

import { useState } from 'react'
import { View, StyleSheet, ScrollView, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Text, Card, Button, Divider, Switch } from 'react-native-paper'
import { useRouter } from 'expo-router'
import { useHouseholdStore } from '@/src/store/householdStore'

export default function SettingsScreen() {
  const router = useRouter()
  const { currentHousehold, setCurrentHousehold } = useHouseholdStore()

  const [notifications, setNotifications] = useState(true)

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Account Section */}
        <View style={styles.section}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Cuenta
          </Text>
          <Card style={styles.card}>
            <Card.Content>
              <View style={styles.settingRow}>
                <Text variant="bodyMedium" style={styles.settingLabel}>
                  Usuario
                </Text>
                <Text variant="bodySmall" style={styles.settingValue}>
                  usuario@example.com
                </Text>
              </View>
              <Divider style={styles.divider} />
              <View style={styles.settingRow}>
                <Text variant="bodyMedium" style={styles.settingLabel}>
                  Versión de la app
                </Text>
                <Text variant="bodySmall" style={styles.settingValue}>
                  1.0.0
                </Text>
              </View>
            </Card.Content>
          </Card>
        </View>

        {/* Household Section */}
        {currentHousehold && (
          <View style={styles.section}>
            <Text variant="titleMedium" style={styles.sectionTitle}>
              Household Actual
            </Text>
            <Card style={styles.card}>
              <Card.Content>
                <View style={styles.settingRow}>
                  <Text variant="bodyMedium" style={styles.settingLabel}>
                    {currentHousehold.name}
                  </Text>
                  <Text variant="labelSmall" style={styles.settingValue}>
                    ✓ Activo
                  </Text>
                </View>
              </Card.Content>
            </Card>
          </View>
        )}


        {/* Notifications Section */}
        <View style={styles.section}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Notificaciones
          </Text>
          <Card style={styles.card}>
            <Card.Content>
              <View style={styles.settingRow}>
                <View style={styles.settingLabelContainer}>
                  <Text variant="bodyMedium" style={styles.settingLabel}>
                    Notificaciones
                  </Text>
                  <Text variant="labelSmall" style={styles.settingDescription}>
                    Recibir alertas de pagos y gastos
                  </Text>
                </View>
                <Switch value={notifications} onValueChange={setNotifications} />
              </View>
            </Card.Content>
          </Card>
        </View>

        {/* Help & Support Section */}
        <View style={styles.section}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Ayuda & Soporte
          </Text>
          <Card style={styles.card}>
            <Card.Content>
              <Button
                mode="text"
                onPress={() => Alert.alert('Ayuda', 'Contacta a soporte@household.app')}
                style={styles.helpButton}
              >
                Contactar soporte
              </Button>
              <Divider style={styles.divider} />
              <Button
                mode="text"
                onPress={() => Alert.alert('Política', 'Política de privacidad disponible en nuestro sitio web')}
                style={styles.helpButton}
              >
                Política de privacidad
              </Button>
              <Divider style={styles.divider} />
              <Button
                mode="text"
                onPress={() => Alert.alert('Términos', 'Términos de servicio disponibles en nuestro sitio web')}
                style={styles.helpButton}
              >
                Términos de servicio
              </Button>
            </Card.Content>
          </Card>
        </View>

        {/* Sign Out Button */}
        <View style={styles.section}>
          <Button
            mode="outlined"
            onPress={() =>
              Alert.alert(
                'Cerrar sesión',
                '¿Estás seguro de que quieres cerrar sesión?',
                [
                  { text: 'Cancelar', style: 'cancel' },
                  {
                    text: 'Cerrar sesión',
                    style: 'destructive',
                    onPress: () => {
                      // Clear household from store and navigate to onboarding
                      setCurrentHousehold(null)
                      router.replace('/onboarding')
                    }
                  }
                ]
              )
            }
            style={styles.logoutButton}
            labelStyle={styles.logoutButtonLabel}
            icon="logout"
          >
            Cerrar sesión
          </Button>
        </View>
      </ScrollView>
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
  section: {
    marginBottom: 24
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
  sectionButtonLabel: {
    fontSize: 12,
    fontWeight: '600'
  },
  card: {
    backgroundColor: '#FFFFFF',
    elevation: 1
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12
  },
  settingLabelContainer: {
    flex: 1,
    marginRight: 12
  },
  settingLabel: {
    fontWeight: '500',
    color: '#1B1B1F',
    marginBottom: 2
  },
  settingValue: {
    color: '#757575'
  },
  settingDescription: {
    color: '#BDBDBD',
    marginTop: 4
  },
  divider: {
    marginVertical: 4
  },
  exportButton: {
    marginTop: 8
  },
  helpButton: {
    paddingHorizontal: 0,
    paddingVertical: 8
  },
  logoutButton: {
    borderColor: '#B00020',
    marginHorizontal: 16
  },
  logoutButtonLabel: {
    color: '#B00020',
    fontWeight: '600'
  },
  syncButtonLabel: {
    fontSize: 12,
    fontWeight: '600'
  }
})
