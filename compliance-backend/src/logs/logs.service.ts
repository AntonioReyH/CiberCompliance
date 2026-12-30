import { Injectable } from '@nestjs/common';
import { PrismaService, GENESIS_HASH, calcularHashLog } from '../prisma.service';

@Injectable()
export class LogsService {
  constructor(private prisma: PrismaService) {}

  async create(data: any) {
    return this.prisma.auditLog.create({
      data: {
        usuarioId: data.usuarioId ? Number(data.usuarioId) : null,
        entidadTipo: data.entidadTipo || 'General',
        entidadId: data.entidadId || 'N/A',
        tipoHistorial: data.tipoHistorial || 'Sistema',
        accion: data.accion,
        notaContexto: data.notaContexto || null,
        archivoVinc: data.archivoVinc || null,
      },
    });
  }

  async findAll() {
    return this.prisma.auditLog.findMany({
      include: {
        usuario: { select: { id: true, nombre: true, email: true } },
      },
      orderBy: { id: 'desc' },
    });
  }

  async verificarCadena() {
    const logs = await this.prisma.auditLog.findMany({
      orderBy: { id: 'asc' },
    });

    if (logs.length === 0) {
      return {
        integra: true,
        totalRegistros: 0,
        headHash: GENESIS_HASH,
        ultimoTimestamp: null,
        errores: [],
        algoritmo: 'SHA-256 (prevHash|timestampISO|usuarioId|entidadTipo|entidadId|tipoHistorial|accion|notaContexto|archivoVinc)',
      };
    }

    const errores: { id: number; motivo: string; hashEsperado: string; hashRegistrado: string }[] = [];
    let hashAnteriorEsperado = GENESIS_HASH;

    for (const log of logs) {
      if (log.prevHash !== hashAnteriorEsperado) {
        errores.push({
          id: log.id,
          motivo: 'Enlace roto: prevHash no coincide con el hash del registro anterior (posible eliminación o reordenamiento de fila).',
          hashEsperado: hashAnteriorEsperado,
          hashRegistrado: log.prevHash,
        });
      }

      const hashRecalculado = calcularHashLog({
        prevHash: log.prevHash,
        timestampIso: new Date(log.timestamp).toISOString(),
        usuarioId: log.usuarioId,
        entidadTipo: log.entidadTipo,
        entidadId: log.entidadId,
        tipoHistorial: log.tipoHistorial,
        accion: log.accion,
        notaContexto: log.notaContexto,
        archivoVinc: log.archivoVinc,
      });

      if (log.hash !== hashRecalculado) {
        errores.push({
          id: log.id,
          motivo: 'Alteración de contenido detectada: los datos de este registro fueron modificados después de su creación.',
          hashEsperado: hashRecalculado,
          hashRegistrado: log.hash,
        });
      }

      hashAnteriorEsperado = log.hash;
    }

    const ultimo = logs[logs.length - 1];

    return {
      integra: errores.length === 0,
      totalRegistros: logs.length,
      headHash: ultimo.hash,
      ultimoId: ultimo.id,
      ultimoTimestamp: ultimo.timestamp,
      errores,
      algoritmo: 'SHA-256 (prevHash|timestampISO|usuarioId|entidadTipo|entidadId|tipoHistorial|accion|notaContexto|archivoVinc)',
    };
  }
}
