/**
 * Pantalla de Reportes
 * Permite generar PDFs individuales con las deudas de cada miembro
 */

import React, { useMemo, useCallback } from 'react'
import { View, ScrollView, StyleSheet, Alert } from 'react-native'
import { Card, Text, Button } from 'react-native-paper'
import { useHouseholdStore, useMemberStore, usePaymentStore } from '@/src/store'
import { MemberAvatar } from '@/src/components/MemberAvatar'
import { EmptyState } from '@/src/components/EmptyState'
import { generateMemberReportPDF } from '@/src/utils/pdfGenerator'

/**
 * Pantalla principal de Reportes
 * Muestra lista de miembros y permite generar PDFs individuales
 */
export default function ReportsScreen() {
  // Obtener datos de los stores
  const { currentHousehold } = useHouseholdStore()
  const { members: allMembers } = useMemberStore()
  const { payments } = usePaymentStore()

  // Filtrar miembros del household actual
  const members = useMemo(() => {
    if (!currentHousehold) return []
    return allMembers.filter(m => m.householdId === currentHousehold.id)
  }, [currentHousehold, allMembers])

  // Handler para generar PDF de un miembro
  const handleGeneratePDF = useCallback(
    async (memberId: string) => {
      try {
        const member = members.find(m => m.id === memberId)
        if (!member || !currentHousehold) {
          Alert.alert('Error', 'No se encontró el miembro o household')
          return
        }

        // Generar PDF
        await generateMemberReportPDF(
          member,
          currentHousehold,
          payments,
          allMembers
        )

        // Mostrar mensaje de éxito
        Alert.alert(
          'Éxito',
          `Reporte PDF de ${member.name} generado correctamente`
        )
      } catch (error) {
        console.error('Error generating PDF:', error)
        Alert.alert(
          'Error',
          'No se pudo generar el reporte. Intenta de nuevo.'
        )
      }
    },
    [members, currentHousehold, payments, allMembers]
  )

  // Empty state si no hay household
  if (!currentHousehold) {
    return (
      <View style={styles.container}>
        <EmptyState
          icon="building"
          title="Sin Household"
          description="No hay un household activo. Crea uno primero."
        />
      </View>
    )
  }

  // Empty state si no hay miembros
  if (members.length === 0) {
    return (
      <ScrollView style={styles.container}>
        <Card style={styles.headerCard}>
          <Card.Content>
            <Text variant="headlineSmall">Reportes Individuales</Text>
            <Text variant="bodySmall">
              Genera un reporte PDF para cada miembro mostrando sus deudas
              pendientes
            </Text>
          </Card.Content>
        </Card>

        <EmptyState
          icon="users"
          title="Sin miembros"
          description="No hay miembros en este household. Agrega miembros primero."
        />
      </ScrollView>
    )
  }

  // Render: Lista de miembros
  return (
    <ScrollView style={styles.container}>
      {/* Header Card */}
      <Card style={styles.headerCard}>
        <Card.Content>
          <Text variant="headlineSmall">Reportes Individuales</Text>
          <Text variant="bodySmall">
            Genera un reporte PDF para cada miembro mostrando sus deudas
            pendientes
          </Text>
        </Card.Content>
      </Card>

      {/* Lista de miembros */}
      {members.map(member => (
        <Card key={member.id} style={styles.memberCard}>
          <Card.Content>
            <View style={styles.memberRow}>
              {/* Avatar */}
              <View style={styles.avatarContainer}>
                <MemberAvatar member={member} size="medium" />
              </View>

              {/* Información del miembro */}
              <View style={styles.memberInfo}>
                <Text variant="bodyLarge" style={styles.memberName}>
                  {member.name}
                </Text>
                <Text variant="bodySmall" style={styles.memberRole}>
                  {member.role === 'admin' ? 'Administrador' : 'Miembro'}
                </Text>
              </View>

              {/* Botón de generar PDF */}
              <View style={styles.buttonContainer}>
                <Button
                  mode="contained"
                  icon="file-pdf-box"
                  onPress={() => handleGeneratePDF(member.id)}
                  style={styles.pdfButton}
                  labelStyle={styles.buttonLabel}
                >
                  PDF
                </Button>
              </View>
            </View>
          </Card.Content>
        </Card>
      ))}

      {/* Spacer al final */}
      <View style={styles.spacer} />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA'
  },
  headerCard: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
    backgroundColor: '#FFFFFF',
    elevation: 1
  },
  memberCard: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 8,
    backgroundColor: '#FFFFFF',
    elevation: 1
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4
  },
  avatarContainer: {
    marginRight: 16
  },
  memberInfo: {
    flex: 1,
    justifyContent: 'center'
  },
  memberName: {
    fontWeight: '600',
    color: '#1B1B1F'
  },
  memberRole: {
    color: '#757575',
    marginTop: 4
  },
  buttonContainer: {
    marginLeft: 8
  },
  pdfButton: {
    minWidth: 70
  },
  buttonLabel: {
    fontSize: 12
  },
  spacer: {
    height: 32
  }
})
