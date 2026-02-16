// src/components/MemberAvatar.tsx
/**
 * Avatar de un miembro del household
 * Muestra iniciales, badge de rol, nombre opcional
 */

import React, { memo, useMemo } from 'react'
import { View, StyleSheet } from 'react-native'
import { Avatar, Text, Badge } from 'react-native-paper'
import { Member } from '@/src/database/models'
import { getInitials, getAvatarColor, getRoleLabel } from '@/src/utils/formatting'

interface MemberAvatarProps {
  member: Member
  size?: 'small' | 'medium' | 'large'
  showName?: boolean
  showRole?: boolean
}

/**
 * Obtener tamaño del avatar en píxeles
 */
function getSizePixels(size: 'small' | 'medium' | 'large'): number {
  const sizes = {
    small: 40,
    medium: 56,
    large: 72
  }
  return sizes[size]
}

/**
 * Componente MemberAvatar
 * Renderiza un avatar circular con iniciales del miembro
 *
 * @param member - Objeto Member con datos del miembro
 * @param size - Tamaño: 'small' (40px), 'medium' (56px), 'large' (72px)
 * @param showName - Mostrar nombre debajo del avatar
 * @param showRole - Mostrar badge del rol
 */
export const MemberAvatar = memo<MemberAvatarProps>(
  ({ member, size = 'medium', showName = false, showRole = false }) => {
    const sizePixels = getSizePixels(size)
    const initials = useMemo(() => getInitials(member.name), [member.name])
    const avatarColor = useMemo(() => getAvatarColor(member.name), [member.name])

    return (
      <View style={styles.container}>
        <View style={styles.avatarWrapper}>
          <Avatar.Text
            size={sizePixels}
            label={initials}
            style={{
              backgroundColor: avatarColor
            }}
            labelStyle={{
              fontWeight: '600'
            }}
          />

          {/* Badge de rol */}
          {showRole && (member as any).role && (
            <Badge
              size={24}
              style={[
                styles.roleBadge,
                {
                  backgroundColor: (member as any).role === 'admin' ? '#2196F3' : '#757575'
                }
              ]}
            >
              {(member as any).role === 'admin' ? '⭐' : '👤'}
            </Badge>
          )}
        </View>

        {/* Nombre */}
        {showName && (
          <Text variant="labelSmall" style={styles.name} numberOfLines={1}>
            {member.name}
          </Text>
        )}

        {/* Rol */}
        {showRole && (member as any).role && (
          <Text
            variant="labelSmall"
            style={[
              styles.role,
              {
                color: (member as any).role === 'admin' ? '#2196F3' : '#757575'
              }
            ]}
            numberOfLines={1}
          >
            {getRoleLabel((member as any).role)}
          </Text>
        )}
      </View>
    )
  }
)

const styles = StyleSheet.create({
  container: {
    alignItems: 'center'
  },
  avatarWrapper: {
    position: 'relative'
  },
  roleBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    borderWidth: 2,
    borderColor: '#FFFFFF'
  },
  name: {
    marginTop: 8,
    maxWidth: 80,
    textAlign: 'center'
  },
  role: {
    marginTop: 2,
    textAlign: 'center'
  }
})

MemberAvatar.displayName = 'MemberAvatar'
