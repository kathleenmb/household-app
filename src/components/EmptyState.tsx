// src/components/EmptyState.tsx
/**
 * Estado vacío genérico
 * Muestra cuando no hay datos disponibles
 */

import React, { memo, useCallback } from 'react'
import { View, StyleSheet } from 'react-native'
import { Text, Button } from 'react-native-paper'
import {
  ShoppingCart,
  Users,
  FileText,
  Plus,
  Search,
  AlertCircle
} from 'lucide-react-native'

interface EmptyStateProps {
  icon?: 'shopping-cart' | 'users' | 'file-text' | 'search' | 'alert' | 'plus'
  title: string
  description: string
  actionLabel?: string
  onAction?: () => void
  customIcon?: React.ReactNode
}

/**
 * Renderizar el ícono correcto
 */
function renderIcon(iconName?: string, customIcon?: React.ReactNode, size: number = 64) {
  if (customIcon) {
    return customIcon
  }

  const iconProps = {
    size,
    color: '#BDBDBD',
    strokeWidth: 1.5
  }

  switch (iconName) {
    case 'shopping-cart':
      return <ShoppingCart {...iconProps} />
    case 'users':
      return <Users {...iconProps} />
    case 'file-text':
      return <FileText {...iconProps} />
    case 'search':
      return <Search {...iconProps} />
    case 'alert':
      return <AlertCircle {...iconProps} />
    case 'plus':
      return <Plus {...iconProps} />
    default:
      return <FileText {...iconProps} />
  }
}

/**
 * Componente EmptyState
 * Muestra un estado vacío con ícono, título, descripción y botón de acción
 *
 * @param icon - Nombre del ícono predefinido
 * @param title - Título del estado vacío
 * @param description - Descripción del estado vacío
 * @param actionLabel - Texto del botón de acción
 * @param onAction - Callback cuando se presiona el botón
 * @param customIcon - Ícono personalizado (reemplaza el icono predefinido)
 */
export const EmptyState = memo<EmptyStateProps>(
  ({
    icon = 'file-text',
    title,
    description,
    actionLabel,
    onAction,
    customIcon
  }) => {
    const handleActionPress = useCallback(() => {
      onAction?.()
    }, [onAction])

    return (
      <View style={styles.container}>
        <View style={styles.iconContainer}>
          {renderIcon(icon, customIcon, 72)}
        </View>

        <Text variant="headlineSmall" style={styles.title}>
          {title}
        </Text>

        <Text variant="bodyMedium" style={styles.description}>
          {description}
        </Text>

        {actionLabel && onAction && (
          <Button
            mode="contained"
            onPress={handleActionPress}
            style={styles.button}
            labelStyle={styles.buttonLabel}
          >
            {actionLabel}
          </Button>
        )}
      </View>
    )
  }
)

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 48
  },
  iconContainer: {
    marginBottom: 24,
    opacity: 0.6
  },
  title: {
    textAlign: 'center',
    marginBottom: 8,
    color: '#1B1B1F',
    fontWeight: '600'
  },
  description: {
    textAlign: 'center',
    color: '#757575',
    marginBottom: 24,
    lineHeight: 20
  },
  button: {
    marginTop: 8
  },
  buttonLabel: {
    fontSize: 14,
    fontWeight: '600'
  }
})

EmptyState.displayName = 'EmptyState'
