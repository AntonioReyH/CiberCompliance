import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class ControlesService {
  constructor(private prisma: PrismaService) {}

  // Helper para calcular diffs granulares entre árboles de hitos
  private generarDiffHitos(anteriores: any[], nuevos: any[]): string[] {
    const cambios: string[] = [];

    const aplanar = (lista: any[], tipo: 'tarea' | 'subtarea' = 'tarea'): Map<string, any> => {
      const mapa = new Map<string, any>();
      for (const item of lista || []) {
        mapa.set(item.codigo, { ...item, tipo });
        if (item.subtareas && item.subtareas.length > 0) {
          const subMapa = aplanar(item.subtareas, 'subtarea');
          subMapa.forEach((v, k) => mapa.set(k, v));
        }
      }
      return mapa;
    };

    const mapAnt = aplanar(anteriores);
    const mapNue = aplanar(nuevos);

    // Detectar eliminados
    mapAnt.forEach((val, key) => {
      if (!mapNue.has(key)) {
        cambios.push(`Se borró la ${val.tipo} '${val.descripcion}'`);
      }
    });

    // Detectar creados y modificados
    mapNue.forEach((val, key) => {
      const prev = mapAnt.get(key);
      if (!prev) {
        cambios.push(`Se creó la ${val.tipo} '${val.descripcion}'`);
      } else {
        if (prev.descripcion !== val.descripcion) {
          cambios.push(`Se modificó la ${val.tipo} '${prev.descripcion}' a '${val.descripcion}'`);
        }
        if (!prev.implementada && val.implementada) {
          cambios.push(`Se marcó completada la ${val.tipo} '${val.descripcion}'`);
        } else if (prev.implementada && !val.implementada) {
          cambios.push(`Se marcó como pendiente la ${val.tipo} '${val.descripcion}'`);
        }
        if (!prev.verificada && val.verificada) {
          cambios.push(`Se verificó la ${val.tipo} '${val.descripcion}'`);
        } else if (prev.verificada && !val.verificada) {
          cambios.push(`Se retiró la verificación de la ${val.tipo} '${val.descripcion}'`);
        }
        if ((prev.archivos?.length || 0) < (val.archivos?.length || 0)) {
          cambios.push(`Se adjuntó evidencia documental en la ${val.tipo} '${val.descripcion}'`);
        }
        if ((prev.comentarios?.length || 0) < (val.comentarios?.length || 0)) {
          cambios.push(`Se añadió un comentario en la ${val.tipo} '${val.descripcion}'`);
        }
      }
    });

    return cambios;
  }

  private async guardarArbolHitos(
    hitos: any[],
    owner: { controlId?: number; evaluacionId?: number },
    usuarioId: number | null,
  ) {
    for (const hito of hitos || []) {
      const creado = await this.prisma.hito.create({
        data: {
          codigo: hito.codigo,
          descripcion: hito.descripcion,
          relacionSiguiente: hito.relacionSiguiente || 'AND',
          implementada: Boolean(hito.implementada),
          verificada: Boolean(hito.verificada),
          verificadoPorId: hito.verificada ? usuarioId : null,
          controlId: owner.controlId ?? null,
          evaluacionId: owner.evaluacionId ?? null,
          archivos: {
            create: (hito.archivos || []).map((a: any) => ({
              codigo: a.codigo,
              nombre: a.nombre,
              fileUrl: a.fileUrl || '',
              subidoPorId: usuarioId,
            })),
          },
          comentarios: {
            create: (hito.comentarios || []).map((c: any) => ({
              codigo: c.codigo,
              texto: c.texto,
              autorId: usuarioId,
            })),
          },
        },
      });

      if (hito.subtareas && hito.subtareas.length > 0) {
        for (const sub of hito.subtareas) {
          await this.prisma.hito.create({
            data: {
              codigo: sub.codigo,
              descripcion: sub.descripcion,
              relacionSiguiente: sub.relacionSiguiente || 'AND',
              implementada: Boolean(sub.implementada),
              verificada: Boolean(sub.verificada),
              verificadoPorId: sub.verificada ? usuarioId : null,
              parentHitoId: creado.id,
              archivos: {
                create: (sub.archivos || []).map((a: any) => ({
                  codigo: a.codigo,
                  nombre: a.nombre,
                  fileUrl: a.fileUrl || '',
                  subidoPorId: usuarioId,
                })),
              },
              comentarios: {
                create: (sub.comentarios || []).map((c: any) => ({
                  codigo: c.codigo,
                  texto: c.texto,
                  autorId: usuarioId,
                })),
              },
            },
          });
        }
      }
    }
  }

  private mapearHitoSalida(h: any): any {
    return {
      ...h,
      archivos: (h.archivos || []).map((a: any) => ({
        id: a.id,
        codigo: a.codigo,
        nombre: a.nombre,
        fileUrl: a.fileUrl,
        fecha: new Date(a.fechaSubida).toLocaleString('es-CL'),
      })),
      comentarios: (h.comentarios || []).map((c: any) => ({
        id: c.id,
        codigo: c.codigo,
        texto: c.texto,
        autor: c.autor?.nombre || 'Admin_Sistema',
        fecha: new Date(c.fecha).toLocaleString('es-CL'),
      })),
      subtareas: (h.subtareas || []).map((s: any) => this.mapearHitoSalida(s)),
    };
  }

  // ==========================================
  // CONTROLES
  // ==========================================

  async create(data: any) {
    const usuarioId = data.usuarioId ? Number(data.usuarioId) : null;

    const control = await this.prisma.control.create({
      data: {
        codigo: data.codigo,
        descripcion: data.descripcion,
        estado: data.estado || 'No Implementado',
        requiereEnvioANCI: Boolean(data.requiereEnvioANCI),
        creadoPorId: usuarioId,
        normasAsociadas: data.normasIds?.length
          ? { connect: data.normasIds.map((id: number) => ({ id: Number(id) })) }
          : undefined,
      },
    });

    await this.guardarArbolHitos(data.hitos || [], { controlId: control.id }, usuarioId);

    const diffs = this.generarDiffHitos([], data.hitos || []);
    const detalle = diffs.length > 0 ? ` Detalle: ${diffs.join('; ')}.` : '';

    await this.prisma.auditLog.create({
      data: {
        usuarioId,
        entidadTipo: 'Controles',
        entidadId: control.codigo,
        tipoHistorial: 'Regla',
        accion: `Se creó el control '${control.codigo}'.${detalle}`,
        notaContexto: data.notaContexto || null,
      },
    });
    if (data.asignadoVerificacionId) {
      await this.prisma.notificacion.create({
        data: {
          titulo: `Verificación requerida en Control ${control.codigo}`,
          descripcion:
            data.notaContexto ||
            `Se solicita revisar y verificar las tareas completadas en '${control.codigo} - ${control.descripcion}'.`,
          modulo: 'Seguimiento',
          rutaDestino: '/seguimiento',
          usuarioId: Number(data.asignadoVerificacionId),
          creadoPorId: usuarioId,
        },
      });
    }

    return control;
  }

  async findAll() {
    const controles = await this.prisma.control.findMany({
      where: { isActive: true },
      include: {
        normasAsociadas: { select: { id: true, codigo: true, titulo: true, tipo: true } },
        archivosGenerales: { where: { isArchived: false }, orderBy: { fechaSubida: 'desc' } },
        hitos: {
          where: { parentHitoId: null },
          include: {
            archivos: true,
            comentarios: { include: { autor: { select: { nombre: true } } } },
            subtareas: {
              include: {
                archivos: true,
                comentarios: { include: { autor: { select: { nombre: true } } } },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const logs = await this.prisma.auditLog.findMany({
      where: { entidadTipo: 'Controles' },
      include: { usuario: { select: { nombre: true } } },
      orderBy: { timestamp: 'desc' },
    });

    return controles.map((c) => ({
      ...c,
      hitos: c.hitos.map((h) => this.mapearHitoSalida(h)),
      archivosGenerales: c.archivosGenerales.map((a) => ({
        id: a.id,
        codigo: a.codigo,
        nombre: a.nombre,
        fileUrl: a.fileUrl,
        fecha: new Date(a.fechaSubida).toLocaleString('es-CL'),
      })),
      logsAcciones: logs
        .filter((l) => l.entidadId === c.codigo)
        .map((l) => ({
          id: l.id,
          fecha: new Date(l.timestamp).toLocaleString('es-CL'),
          usuario: l.usuario?.nombre || 'Admin_Sistema',
          accion: l.accion,
          tipoHistorial: l.tipoHistorial,
          notaContexto: l.notaContexto,
        })),
    }));
  }

  async findOne(id: number) {
    return this.prisma.control.findUnique({
      where: { id },
      include: { hitos: true, normasAsociadas: true, archivosGenerales: true },
    });
  }

  async update(id: number, data: any) {
    const usuarioId = data.usuarioId ? Number(data.usuarioId) : null;

    const previo = await this.prisma.control.findUnique({
      where: { id },
      include: {
        hitos: {
          where: { parentHitoId: null },
          include: { archivos: true, comentarios: true, subtareas: { include: { archivos: true, comentarios: true } } },
        },
      },
    });

    const control = await this.prisma.control.update({
      where: { id },
      data: {
        descripcion: data.descripcion,
        estado: data.estado,
        requiereEnvioANCI: Boolean(data.requiereEnvioANCI),
        normasAsociadas: data.normasIds
          ? { set: data.normasIds.map((nid: number) => ({ id: Number(nid) })) }
          : undefined,
      },
    });

    await this.prisma.hito.deleteMany({ where: { controlId: id } });
    await this.guardarArbolHitos(data.hitos || [], { controlId: id }, usuarioId);

    const diffs = this.generarDiffHitos(previo?.hitos || [], data.hitos || []);
    const detalleHitos = diffs.length > 0 ? diffs.join('; ') : `Actualización general del control '${control.codigo}' (Estado: ${control.estado})`;

    await this.prisma.auditLog.create({
      data: {
        usuarioId,
        entidadTipo: 'Controles',
        entidadId: control.codigo,
        tipoHistorial: diffs.length > 0 ? 'Hitos' : 'Regla',
        accion: `${detalleHitos}.`,
        notaContexto: data.notaContexto || null,
      },
    });

    if (data.asignadoVerificacionId) {
      await this.prisma.notificacion.create({
        data: {
          titulo: `Verificación requerida en Control ${control.codigo}`,
          descripcion:
            data.notaContexto ||
            `Se solicita revisar y verificar las tareas completadas en '${control.codigo} - ${control.descripcion}'.`,
          modulo: 'Seguimiento',
          rutaDestino: '/seguimiento',
          usuarioId: Number(data.asignadoVerificacionId),
          creadoPorId: usuarioId,
        },
      });
    }

    return control;
  }

  async sincronizarControles(payload: { cambios: any[]; notaContexto?: string; usuarioId?: number }) {
    const usuarioId = payload.usuarioId ? Number(payload.usuarioId) : null;

    for (const cambio of payload.cambios) {
      if (cambio.tipo === 'Nuevo' && cambio.remoto) {
        const existe = await this.prisma.control.findUnique({ where: { codigo: cambio.codigo } });
        if (!existe) {
          await this.prisma.control.create({
            data: {
              codigo: cambio.codigo,
              descripcion: cambio.remoto.descripcion || '',
              estado: 'No Implementado',
              creadoPorId: usuarioId,
            },
          });
        } else {
          await this.prisma.control.update({
            where: { codigo: cambio.codigo },
            data: { descripcion: cambio.remoto.descripcion || '', isActive: true },
          });
        }

        await this.prisma.auditLog.create({
          data: {
            usuarioId,
            entidadTipo: 'Controles',
            entidadId: cambio.codigo,
            tipoHistorial: 'Regla',
            accion: `Control '${cambio.codigo}' sincronizado desde matriz oficial.`,
            notaContexto: payload.notaContexto || null,
          },
        });
      } else if (cambio.tipo === 'Modificado' && cambio.remoto) {
        await this.prisma.control.update({
          where: { codigo: cambio.codigo },
          data: { descripcion: cambio.remoto.descripcion || '' },
        });

        await this.prisma.auditLog.create({
          data: {
            usuarioId,
            entidadTipo: 'Controles',
            entidadId: cambio.codigo,
            tipoHistorial: 'Regla',
            accion: `Descripción de control '${cambio.codigo}' actualizada desde matriz oficial.`,
            notaContexto: payload.notaContexto || null,
          },
        });
      }
    }

    return { ok: true };
  }

  async adjuntarArchivoControl(controlId: number, body: { nombre: string; fileUrl: string; usuarioId?: number }) {
    const usuarioId = body.usuarioId ? Number(body.usuarioId) : null;
    const ctrl = await this.prisma.control.findUnique({ where: { id: controlId } });

    const arch = await this.prisma.archivoAdjunto.create({
      data: {
        nombre: body.nombre,
        fileUrl: body.fileUrl,
        controlId,
        subidoPorId: usuarioId,
      },
    });

    if (ctrl) {
      await this.prisma.auditLog.create({
        data: {
          usuarioId,
          entidadTipo: 'Controles',
          entidadId: ctrl.codigo,
          tipoHistorial: 'Regla',
          accion: `Se adjuntó el documento '${body.nombre}' al control '${ctrl.codigo}'.`,
        },
      });
    }

    return arch;
  }

  async asociarNormaControl(controlId: number, normaId: number, usuarioId?: number) {
    const ctrl = await this.prisma.control.update({
      where: { id: controlId },
      data: { normasAsociadas: { connect: { id: normaId } } },
    });
    const norma = await this.prisma.norma.findUnique({ where: { id: normaId } });

    await this.prisma.auditLog.create({
      data: {
        usuarioId: usuarioId ? Number(usuarioId) : null,
        entidadTipo: 'Controles',
        entidadId: ctrl.codigo,
        tipoHistorial: 'Regla',
        accion: `Se vinculó la fuente normativa '${norma?.codigo} - ${norma?.titulo}' al control '${ctrl.codigo}'.`,
      },
    });

    return { ok: true };
  }

  async desvincularNormaControl(controlId: number, normaId: number) {
    await this.prisma.control.update({
      where: { id: controlId },
      data: { normasAsociadas: { disconnect: { id: normaId } } },
    });
    return { ok: true };
  }

  async agregarComentarioGeneral(
    target: { controlId?: number; evaluacionId?: number },
    body: { texto: string; usuarioId?: number },
  ) {
    const autorId = body.usuarioId ? Number(body.usuarioId) : null;

    await this.prisma.comentario.create({
      data: {
        texto: body.texto,
        autorId,
        controlId: target.controlId ?? null,
        evaluacionId: target.evaluacionId ?? null,
      },
    });

    if (target.controlId) {
      const ctrl = await this.prisma.control.findUnique({ where: { id: target.controlId } });
      if (ctrl) {
        await this.prisma.auditLog.create({
          data: {
            usuarioId: autorId,
            entidadTipo: 'Controles',
            entidadId: ctrl.codigo,
            tipoHistorial: 'Comentario',
            accion: body.texto,
          },
        });
      }
    } else if (target.evaluacionId) {
      const ev = await this.prisma.evaluacion.findUnique({ where: { id: target.evaluacionId } });
      if (ev) {
        await this.prisma.auditLog.create({
          data: {
            usuarioId: autorId,
            entidadTipo: 'Evaluaciones',
            entidadId: ev.codigo,
            tipoHistorial: 'Comentario',
            accion: body.texto,
          },
        });
      }
    }

    return { ok: true };
  }

  async remove(id: number, usuarioId?: number) {
    const control = await this.prisma.control.update({
      where: { id },
      data: { isActive: false },
    });

    await this.prisma.auditLog.create({
      data: {
        usuarioId: usuarioId ? Number(usuarioId) : null,
        entidadTipo: 'Controles',
        entidadId: control.codigo,
        tipoHistorial: 'Regla',
        accion: `Se archivó el control '${control.codigo}'.`,
      },
    });

    return control;
  }

  // ==========================================
  // AUTOEVALUACIONES
  // ==========================================

  async findAllEvaluaciones() {
    const evals = await this.prisma.evaluacion.findMany({
      where: { isActive: true },
      include: {
        hitosComprobables: {
          where: { parentHitoId: null },
          include: {
            archivos: true,
            comentarios: { include: { autor: { select: { nombre: true } } } },
            subtareas: {
              include: {
                archivos: true,
                comentarios: { include: { autor: { select: { nombre: true } } } },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const logs = await this.prisma.auditLog.findMany({
      where: { entidadTipo: 'Evaluaciones' },
      include: { usuario: { select: { nombre: true } } },
      orderBy: { timestamp: 'desc' },
    });

    return evals.map((ev) => ({
      ...ev,
      hitosComprobables: ev.hitosComprobables.map((h) => this.mapearHitoSalida(h)),
      logs: logs
        .filter((l) => l.entidadId === ev.codigo)
        .map((l) => ({
          id: l.id,
          fecha: new Date(l.timestamp).toLocaleString('es-CL'),
          usuario: l.usuario?.nombre || 'Admin_Sistema',
          accion: l.accion,
          tipoHistorial: l.tipoHistorial,
          notaContexto: l.notaContexto,
        })),
    }));
  }

  async createEvaluacion(data: any) {
    const usuarioId = data.usuarioId ? Number(data.usuarioId) : null;

    const evalu = await this.prisma.evaluacion.create({
      data: {
        codigo: data.codigo,
        reglaEvaluar: data.reglaEvaluar,
        estadoAuditoria: data.estadoAuditoria || 'Pendiente de Revisión',
      },
    });

    await this.guardarArbolHitos(data.hitosComprobables || [], { evaluacionId: evalu.id }, usuarioId);

    const diffs = this.generarDiffHitos([], data.hitosComprobables || []);
    const detalle = diffs.length > 0 ? ` Detalle: ${diffs.join('; ')}.` : '';

    await this.prisma.auditLog.create({
      data: {
        usuarioId,
        entidadTipo: 'Evaluaciones',
        entidadId: evalu.codigo,
        tipoHistorial: 'Regla',
        accion: `Se creó la autoevaluación '${evalu.codigo}'.${detalle}`,
        notaContexto: data.notaContexto || null,
      },
    });

    if (data.asignadoVerificacionId) {
      await this.prisma.notificacion.create({
        data: {
          titulo: `Verificación requerida en Autoevaluación ${evalu.codigo}`,
          descripcion:
            data.notaContexto ||
            `Se solicita revisar y verificar las comprobaciones de '${evalu.codigo} - ${evalu.reglaEvaluar}'.`,
          modulo: 'Seguimiento',
          rutaDestino: '/seguimiento',
          usuarioId: Number(data.asignadoVerificacionId),
          creadoPorId: usuarioId,
        },
      });
    }

    return evalu;
  }

  async updateEvaluacion(id: number, data: any) {
    const usuarioId = data.usuarioId ? Number(data.usuarioId) : null;

    const previa = await this.prisma.evaluacion.findUnique({
      where: { id },
      include: {
        hitosComprobables: {
          where: { parentHitoId: null },
          include: { archivos: true, comentarios: true, subtareas: { include: { archivos: true, comentarios: true } } },
        },
      },
    });

    const evalu = await this.prisma.evaluacion.update({
      where: { id },
      data: {
        reglaEvaluar: data.reglaEvaluar,
        estadoAuditoria: data.estadoAuditoria,
      },
    });

    await this.prisma.hito.deleteMany({ where: { evaluacionId: id } });
    await this.guardarArbolHitos(data.hitosComprobables || [], { evaluacionId: id }, usuarioId);

    const diffs = this.generarDiffHitos(previa?.hitosComprobables || [], data.hitosComprobables || []);
    const detalle = diffs.length > 0 ? diffs.join('; ') : `Actualización de autoevaluación '${evalu.codigo}' (Estado: ${evalu.estadoAuditoria})`;

    await this.prisma.auditLog.create({
      data: {
        usuarioId,
        entidadTipo: 'Evaluaciones',
        entidadId: evalu.codigo,
        tipoHistorial: diffs.length > 0 ? 'Hitos' : 'Regla',
        accion: `${detalle}.`,
        notaContexto: data.notaContexto || null,
      },
    });

    if (data.asignadoVerificacionId) {
      await this.prisma.notificacion.create({
        data: {
          titulo: `Verificación requerida en Autoevaluación ${evalu.codigo}`,
          descripcion:
            data.notaContexto ||
            `Se solicita revisar y verificar las comprobaciones de '${evalu.codigo} - ${evalu.reglaEvaluar}'.`,
          modulo: 'Seguimiento',
          rutaDestino: '/seguimiento',
          usuarioId: Number(data.asignadoVerificacionId),
          creadoPorId: usuarioId,
        },
      });
    }

    return evalu;
  }

  async removeEvaluacion(id: number, usuarioId?: number) {
    const evalu = await this.prisma.evaluacion.update({
      where: { id },
      data: { isActive: false },
    });

    await this.prisma.auditLog.create({
      data: {
        usuarioId: usuarioId ? Number(usuarioId) : null,
        entidadTipo: 'Evaluaciones',
        entidadId: evalu.codigo,
        tipoHistorial: 'Regla',
        accion: `Se archivó la autoevaluación '${evalu.codigo}'.`,
      },
    });

    return evalu;
  }
}