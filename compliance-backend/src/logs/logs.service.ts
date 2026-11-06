import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class LogsService {
  constructor(private prisma: PrismaService) {}

  async create(data: any) {
    return this.prisma.auditLog.create({
      data: {
        entidadTipo: data.entidadTipo || 'GENERAL',
        entidadId: data.entidadId || 'SYS',
        tipoHistorial: data.tipoHistorial || 'Acción',
        accion: data.accion,
        notaContexto: data.notaContexto,
        archivoVinc: data.archivoVinc,
        usuarioId: data.usuarioId ? Number(data.usuarioId) : null,
      },
    });
  }

  async findAll() {
    return this.prisma.auditLog.findMany({
      include: {
        usuario: {
          select: { nombre: true, email: true },
        },
      },
      orderBy: { timestamp: 'desc' },
    });
  }
}