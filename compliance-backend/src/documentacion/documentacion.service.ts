import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class DocumentacionService {
  constructor(private prisma: PrismaService) {}

  async create(data: any) {
    const usuarioId = data.usuarioId ? Number(data.usuarioId) : null;

    const norma = await this.prisma.norma.create({
      data: {
        codigo: data.codigo,
        titulo: data.titulo,
        descripcion: data.descripcion || '',
        tipo: data.tipo || 'Norma Interna',
        estado: data.estado || 'Vigente',
        versionActual: data.versionActual || '1.0',
        creadoPorId: usuarioId,
        archivos: {
          create: data.archivos?.map((a: any) => ({
            codigo: a.codigo,
            nombre: a.nombre,
            fileUrl: a.fileUrl,
            isArchived: a.eliminado || false,
            subidoPorId: usuarioId,
          })) || [],
        },
      },
      include: { archivos: true, comentarios: true },
    });

    await this.prisma.auditLog.create({
      data: {
        usuarioId,
        entidadTipo: 'Documentación',
        entidadId: norma.codigo,
        tipoHistorial: 'Norma',
        accion: `Se creó ${norma.tipo} '${norma.codigo} - ${norma.titulo}'.`,
        notaContexto: data.notaContexto || null,
      },
    });

    return norma;
  }

  async findAll() {
    const normas = await this.prisma.norma.findMany({
      where: { isActive: true },
      include: {
        archivos: { orderBy: { fechaSubida: 'desc' } },
        comentarios: {
          include: { autor: { select: { nombre: true } } },
          orderBy: { fecha: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const logs = await this.prisma.auditLog.findMany({
      where: { entidadTipo: 'Documentación' },
      include: { usuario: { select: { nombre: true } } },
      orderBy: { timestamp: 'desc' },
    });

    return normas.map((n) => ({
      ...n,
      logs: logs
        .filter((l) => l.entidadId === n.codigo)
        .map((l) => ({
          fecha: new Date(l.timestamp).toLocaleString('es-CL'),
          usuario: l.usuario?.nombre || 'Admin_Sistema',
          accion: l.accion,
          notaContexto: l.notaContexto,
          archivoVinculado: l.archivoVinc,
        })),
    }));
  }

  async findOne(id: number) {
    return this.prisma.norma.findUnique({
      where: { id },
      include: { archivos: true, comentarios: true },
    });
  }

  async update(id: number, data: any) {
    const usuarioId = data.usuarioId ? Number(data.usuarioId) : null;
    const actual = await this.prisma.norma.findUnique({ where: { id } });
    const nuevaVersion = actual
      ? (parseFloat(actual.versionActual || '1.0') + 0.1).toFixed(1)
      : '1.1';

    const norma = await this.prisma.norma.update({
      where: { id },
      data: {
        titulo: data.titulo,
        descripcion: data.descripcion,
        estado: data.estado,
        versionActual: nuevaVersion,
        archivos: {
          deleteMany: {},
          create: data.archivos?.map((a: any) => ({
            codigo: a.codigo,
            nombre: a.nombre,
            fileUrl: a.fileUrl,
            isArchived: a.eliminado || false,
            subidoPorId: usuarioId,
          })) || [],
        },
      },
      include: { archivos: true, comentarios: true },
    });

    const detalleArchivos =
      data.accionesArchivos && data.accionesArchivos.length > 0
        ? ` | Cambios en archivos: ${data.accionesArchivos.join('; ')}`
        : '';

    await this.prisma.auditLog.create({
      data: {
        usuarioId,
        entidadTipo: 'Documentación',
        entidadId: norma.codigo,
        tipoHistorial: 'Norma',
        accion: `Se actualizó '${norma.codigo}' a v${nuevaVersion} (Estado: ${norma.estado})${detalleArchivos}.`,
        notaContexto: data.notaContexto || null,
      },
    });

    return norma;
  }

  async sincronizarOficial(payload: {
    cambios: any[];
    notaContexto?: string;
    usuarioId?: number;
  }) {
    const usuarioId = payload.usuarioId ? Number(payload.usuarioId) : null;

    for (const cambio of payload.cambios) {
      if (cambio.tipo === 'Nuevo' && cambio.remoto) {
        const existe = await this.prisma.norma.findUnique({
          where: { codigo: cambio.codigo },
        });

        if (existe) {
          await this.prisma.norma.update({
            where: { codigo: cambio.codigo },
            data: {
              titulo: cambio.remoto.titulo,
              descripcion: cambio.remoto.descripcion || '',
              estado: cambio.remoto.estado || 'Vigente',
              tipo: 'Ley Oficial',
              isActive: true,
            },
          });
        } else {
          await this.prisma.norma.create({
            data: {
              codigo: cambio.codigo,
              titulo: cambio.remoto.titulo,
              descripcion: cambio.remoto.descripcion || '',
              estado: cambio.remoto.estado || 'Vigente',
              tipo: 'Ley Oficial',
              versionActual: '1.0',
              creadoPorId: usuarioId,
            },
          });
        }

        await this.prisma.auditLog.create({
          data: {
            usuarioId,
            entidadTipo: 'Documentación',
            entidadId: cambio.codigo,
            tipoHistorial: 'Sincronización',
            accion: `Ley Oficial '${cambio.codigo}' importada desde repositorio oficial.`,
            notaContexto: payload.notaContexto || 'Sincronización oficial desde GitHub',
          },
        });
      } else if (cambio.tipo === 'Modificado' && cambio.remoto) {
        const local = await this.prisma.norma.findUnique({
          where: { codigo: cambio.codigo },
        });
        const nextVer = local
          ? (parseFloat(local.versionActual || '1.0') + 0.1).toFixed(1)
          : '1.1';

        await this.prisma.norma.update({
          where: { codigo: cambio.codigo },
          data: {
            titulo: cambio.remoto.titulo,
            descripcion: cambio.remoto.descripcion || '',
            estado: cambio.remoto.estado || 'Vigente',
            tipo: 'Ley Oficial',
            versionActual: nextVer,
          },
        });

        await this.prisma.auditLog.create({
          data: {
            usuarioId,
            entidadTipo: 'Documentación',
            entidadId: cambio.codigo,
            tipoHistorial: 'Sincronización',
            accion: `Ley Oficial '${cambio.codigo}' actualizada a v${nextVer} desde repositorio oficial.`,
            notaContexto: payload.notaContexto || 'Sincronización oficial desde GitHub',
          },
        });
      } else if (cambio.tipo === 'Eliminado') {
        await this.prisma.norma.update({
          where: { codigo: cambio.codigo },
          data: { estado: 'Derogada' },
        });

        await this.prisma.auditLog.create({
          data: {
            usuarioId,
            entidadTipo: 'Documentación',
            entidadId: cambio.codigo,
            tipoHistorial: 'Sincronización',
            accion: `Ley Oficial '${cambio.codigo}' marcada como Derogada tras sincronización.`,
            notaContexto: payload.notaContexto || null,
          },
        });
      }
    }

    return { ok: true };
  }

  async agregarComentario(
    normaId: number,
    body: { texto: string; usuarioId?: number },
  ) {
    const autorId = body.usuarioId ? Number(body.usuarioId) : null;
    const norma = await this.prisma.norma.findUnique({ where: { id: normaId } });

    const comentario = await this.prisma.comentario.create({
      data: {
        texto: body.texto,
        normaId,
        autorId,
      },
      include: { autor: { select: { nombre: true } } },
    });

    if (norma) {
      await this.prisma.auditLog.create({
        data: {
          usuarioId: autorId,
          entidadTipo: 'Documentación',
          entidadId: norma.codigo,
          tipoHistorial: 'Comentario',
          accion: `Se añadió una nota/comentario en '${norma.codigo}': "${body.texto}".`,
        },
      });
    }

    return comentario;
  }

  async eliminarComentario(comentarioId: number, usuarioId?: number) {
    const com = await this.prisma.comentario.findUnique({
      where: { id: comentarioId },
      include: { norma: true },
    });

    await this.prisma.comentario.delete({ where: { id: comentarioId } });

    if (com?.norma) {
      await this.prisma.auditLog.create({
        data: {
          usuarioId: usuarioId ? Number(usuarioId) : null,
          entidadTipo: 'Documentación',
          entidadId: com.norma.codigo,
          tipoHistorial: 'Comentario',
          accion: `Se eliminó un comentario interno en '${com.norma.codigo}'.`,
        },
      });
    }

    return { ok: true };
  }

  async remove(id: number, usuarioId?: number) {
    const norma = await this.prisma.norma.update({
      where: { id },
      data: { isActive: false },
    });

    await this.prisma.auditLog.create({
      data: {
        usuarioId: usuarioId ? Number(usuarioId) : null,
        entidadTipo: 'Documentación',
        entidadId: norma.codigo,
        tipoHistorial: 'Norma',
        accion: `Se archivó lógicamente '${norma.codigo} - ${norma.titulo}'.`,
      },
    });

    return norma;
  }
}