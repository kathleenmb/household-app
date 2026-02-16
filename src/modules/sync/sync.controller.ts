/**
 * NOTA: Este archivo es para referencia del backend NestJS que se creará más adelante.
 * Actualmente no se utiliza en la app móvil.
 *
 * Se implementará en el proyecto backend separado con los siguientes endpoints:
 * - GET /api/sync?since=timestamp - Pull cambios desde el servidor
 * - POST /api/sync/push - Push cambios al servidor
 *
 * Este archivo se puede eliminar o ignorar durante el desarrollo de la app móvil.
 */

/*
// Pseudocódigo para referencia futura:

import { Controller, Get, Post, Query, Body, Req } from '@nestjs/common'

interface AuthenticatedRequest {
  user: { id: string }
}

interface SyncPushDto {
  operations: Array<{
    type: 'create' | 'update' | 'delete'
    table: string
    record: any
  }>
}

@Controller('api/sync')
export class SyncController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async sync(
    @Query('since') since: string,
    @Req() req: AuthenticatedRequest
  ) {
    const sinceDate = since ? new Date(since) : new Date(0)
    const userId = req.user.id

    // Traer todos los households del usuario
    const households = await this.prisma.household.findMany({
      where: {
        members: { some: { userId } },
        updatedAt: { gte: sinceDate }
      },
      include: {
        members: true,
        expenses: {
          where: { updatedAt: { gte: sinceDate } },
          include: { payments: true }
        }
      }
    })

    return {
      households,
      timestamp: new Date().toISOString()
    }
  }

  @Post('push')
  async push(@Body() data: SyncPushDto, @Req() req: AuthenticatedRequest) {
    // Recibir operaciones del cliente
    // Aplicar a la DB con conflict resolution
    // Retornar confirmación + datos actualizados si hay conflicto
  }
}
*/