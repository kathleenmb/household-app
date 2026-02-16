// src/components/CategoryIcon.tsx
/**
 * Icono de categoría de gasto
 * Muestra un ícono lucide según la categoría
 */

import { memo } from 'react'
import { View } from 'react-native'
import {
  Home,
  Zap,
  ShoppingCart,
  Sparkles,
  Wifi,
  FileText,
  Music,
  Car,
  Heart
} from 'lucide-react-native'
import { getCategoryIcon } from '@/src/utils/formatting'

interface CategoryIconProps {
  category: string
  size?: number
  color?: string
}

/**
 * Renderiza el ícono correcto según la categoría
 */
function renderIcon(category: string, size: number, color: string) {
  const iconName = getCategoryIcon(category).toLowerCase()

  const iconProps = {
    size,
    color,
    strokeWidth: 2
  }

  switch (iconName) {
    case 'home':
      return <Home {...iconProps} />
    case 'zap':
      return <Zap {...iconProps} />
    case 'shopping-cart':
      return <ShoppingCart {...iconProps} />
    case 'sparkles':
      return <Sparkles {...iconProps} />
    case 'wifi':
      return <Wifi {...iconProps} />
    case 'music':
      return <Music {...iconProps} />
    case 'car':
      return <Car {...iconProps} />
    case 'heart':
      return <Heart {...iconProps} />
    case 'file-text':
    default:
      return <FileText {...iconProps} />
  }
}

/**
 * Componente CategoryIcon
 * Muestra un ícono decorativo según la categoría del gasto
 *
 * @param category - Categoría del gasto
 * @param size - Tamaño del ícono en píxeles (default: 24)
 * @param color - Color del ícono (default: #6200EE)
 */
export const CategoryIcon = memo<CategoryIconProps>(
  ({ category, size = 24, color = '#6200EE' }) => {
    return (
      <View style={{ justifyContent: 'center', alignItems: 'center' }}>
        {renderIcon(category, size, color)}
      </View>
    )
  }
)

CategoryIcon.displayName = 'CategoryIcon'
