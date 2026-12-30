import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import * as crypto from 'crypto';

export const GENESIS_HASH = '0'.repeat(64);

export function calcularHashLog(datos: {
  prevHash: string;
  timestampIso: string;
  usuarioId: number | null;
  entidadTipo: string;
  entidadId: string;
  tipoHistorial: string;
  accion: string;
  notaContexto: string | null;
  archivoVinc: string | null;
}): string {
  const payload = [
    datos.prevHash,
    datos.timestampIso,
    datos.usuarioId ?? 'SYSTEM',
    datos.entidadTipo,
    datos.entidadId,
    datos.tipoHistorial,
    datos.accion,
    datos.notaContexto ?? '',
    datos.archivoVinc ?? '',
  ].join('|');

  return crypto.createHash('sha256').update(payload, 'utf8').digest('hex');
}

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  constructor() {
    super();

    const extended = this.$extends({
      query: {
        auditLog: {
          create: async ({ args, query }) => {
            const ultimo = await this.auditLog.findFirst({
              orderBy: { id: 'desc' },
              select: { hash: true },
            });

            const prevHash = ultimo?.hash || GENESIS_HASH;
            const ahora = args.data.timestamp
              ? new Date(args.data.timestamp)
              : new Date();
            ahora.setMilliseconds(0);
            const timestampIso = ahora.toISOString();

            const hash = calcularHashLog({
              prevHash,
              timestampIso,
              usuarioId: (args.data.usuarioId as number) ?? null,
              entidadTipo: String(args.data.entidadTipo || ''),
              entidadId: String(args.data.entidadId || ''),
              tipoHistorial: String(args.data.tipoHistorial || ''),
              accion: String(args.data.accion || ''),
              notaContexto: (args.data.notaContexto as string) ?? null,
              archivoVinc: (args.data.archivoVinc as string) ?? null,
            });

            args.data = {
              ...args.data,
              timestamp: ahora,
              prevHash,
              hash,
            };

            return query(args);
          },
        },
      },
    });

    Object.assign(this, extended);
  }

  async onModuleInit() {
    await this.$connect();
  }
}
