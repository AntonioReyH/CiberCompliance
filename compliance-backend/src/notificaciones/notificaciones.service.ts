import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class NotificacionesService {
  constructor(private prisma: PrismaService) {}

  async create(data: any) {
    const notificacion = await this.prisma.notificacion.create({
      data: {
        titulo: data.titulo,
        descripcion: data.descripcion || null,
        modulo: data.modulo || 'General',
        rutaDestino: data.rutaDestino || '/dashboard',
        usuarioId: Number(data.usuarioId),
        creadoPorId: data.creadoPorId ? Number(data.creadoPorId) : null,
      },
      include: {
        usuario: { select: { id: true, nombre: true, email: true } },
        creadoPor: { select: { id: true, nombre: true } },
      },
    });

    await this.prisma.auditLog.create({
      data: {
        usuarioId: data.creadoPorId ? Number(data.creadoPorId) : null,
        entidadTipo: 'Notificaciones',
        entidadId: `NOTIF-${notificacion.id}`,
        tipoHistorial: 'Asignación',
        accion: `Se asignó la tarea '${notificacion.titulo}' al usuario '${notificacion.usuario.nombre}'.`,
      },
    });

    return notificacion;
  }

  async findAll(usuarioId?: number) {
    return this.prisma.notificacion.findMany({
      where: usuarioId ? { usuarioId } : undefined,
      include: {
        usuario: { select: { id: true, nombre: true, email: true } },
        creadoPor: { select: { id: true, nombre: true } },
      },
      orderBy: [
        { completada: 'asc' },
        { fechaCreacion: 'desc' },
      ],
    });
  }

  async completar(id: number, body: { notaCompletacion?: string; usuarioId?: number }) {
    const notificacion = await this.prisma.notificacion.update({
      where: { id },
      data: {
        completada: true,
        notaCompletacion: body.notaCompletacion || 'Revisado y completado sin observaciones.',
        fechaCompletada: new Date(),
      },
      include: {
        usuario: { select: { id: true, nombre: true } },
      },
    });

    await this.prisma.auditLog.create({
      data: {
        usuarioId: body.usuarioId ? Number(body.usuarioId) : notificacion.usuarioId,
        entidadTipo: 'Notificaciones',
        entidadId: `NOTIF-${notificacion.id}`,
        tipoHistorial: 'Completación',
        accion: `Se marcó como completada la notificación '${notificacion.titulo}' por '${notificacion.usuario.nombre}'.`,
        notaContexto: body.notaCompletacion || null,
      },
    });

    return notificacion;
  }
}