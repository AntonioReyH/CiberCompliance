import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class IncidentesService {
  constructor(private prisma: PrismaService) {}

  private generarDiffPasos(anteriores: any[], nuevos: any[]): string[] {
    const cambios: string[] = [];
    const mapAnt = new Map((anteriores || []).map((p) => [p.codigo, p]));
    const mapNue = new Map((nuevos || []).map((p) => [p.codigo, p]));

    mapAnt.forEach((val, key) => {
      if (!mapNue.has(key)) {
        cambios.push(`Se eliminó el paso de mitigación '${val.descripcion}'`);
      }
    });

    mapNue.forEach((val, key) => {
      const prev = mapAnt.get(key);
      if (!prev) {
        cambios.push(`Se añadió el paso de mitigación '${val.descripcion}'`);
      } else {
        if (prev.descripcion !== val.descripcion) {
          cambios.push(`Se modificó el paso '${prev.descripcion}' a '${val.descripcion}'`);
        }
        if (!prev.completada && val.completada) {
          cambios.push(`Se marcó completado el paso de mitigación '${val.descripcion}'`);
        } else if (prev.completada && !val.completada) {
          cambios.push(`Se reabrió el paso de mitigación '${val.descripcion}'`);
        }
      }
    });

    return cambios;
  }

  async create(data: any) {
    const usuarioId = data.usuarioId ? Number(data.usuarioId) : null;

    const incidente = await this.prisma.incidente.create({
      data: {
        codigo: data.codigo,
        tipo: data.tipo,
        descripcion: data.descripcion,
        nivel: data.nivel || 'Medio',
        estado: data.estado || 'Registrado',
        fechaOcurrencia: new Date(data.fechaOcurrencia),
        estadoReporteANCI: 'No Generado',
        creadoPorId: usuarioId,
        pasosMitigacion: {
          create: (data.pasosMitigacion || []).map((paso: any) => ({
            codigo: paso.codigo,
            descripcion: paso.descripcion,
            completada: Boolean(paso.completada),
          })),
        },
      },
    });

    const diffs = this.generarDiffPasos([], data.pasosMitigacion || []);
    const detalle = diffs.length > 0 ? ` Detalle: ${diffs.join('; ')}.` : '';

    await this.prisma.auditLog.create({
      data: {
        usuarioId,
        entidadTipo: 'Incidentes',
        entidadId: incidente.codigo,
        tipoHistorial: 'Incidente',
        accion: `Se declaró el incidente '${incidente.codigo}' (${incidente.tipo}, Severidad: ${incidente.nivel}).${detalle}`,
        notaContexto: data.notaContexto || null,
      },
    });

    return incidente;
  }

  async findAll() {
    const incidentes = await this.prisma.incidente.findMany({
      where: { isActive: true },
      include: {
        creadoPor: { select: { id: true, nombre: true, email: true } },
        comentarios: {
          include: { autor: { select: { nombre: true } } },
          orderBy: { fecha: 'desc' },
        },
        pasosMitigacion: {
          include: {
            comentarios: {
              include: { autor: { select: { nombre: true } } },
              orderBy: { fecha: 'desc' },
            },
          },
          orderBy: { id: 'asc' },
        },
        reportesGenerados: {
          include: {
            generadoPor: { select: { id: true, nombre: true, email: true } },
          },
          orderBy: { version: 'desc' },
        },
      },
      orderBy: { fechaCreacion: 'desc' },
    });

    const logs = await this.prisma.auditLog.findMany({
      where: { entidadTipo: 'Incidentes' },
      include: { usuario: { select: { nombre: true } } },
      orderBy: { timestamp: 'desc' },
    });

    return incidentes.map((inc) => ({
      ...inc,
      logs: logs
        .filter((l) => l.entidadId === inc.codigo)
        .map((l) => ({
          id: l.id,
          fecha: new Date(l.timestamp).toLocaleString('es-CL'),
          usuario: l.usuario?.nombre || 'Admin_Sistema',
          accion: l.accion,
          notaContexto: l.notaContexto,
          archivoVinc: l.archivoVinc,
        })),
    }));
  }

  async findOne(id: number) {
    return this.prisma.incidente.findUnique({
      where: { id },
      include: {
        pasosMitigacion: { include: { comentarios: true } },
        reportesGenerados: true,
        comentarios: true,
      },
    });
  }

  async update(id: number, data: any) {
    const usuarioId = data.usuarioId ? Number(data.usuarioId) : null;

    const previo = await this.prisma.incidente.findUnique({
      where: { id },
      include: { pasosMitigacion: true },
    });

    const incidente = await this.prisma.incidente.update({
      where: { id },
      data: {
        tipo: data.tipo,
        descripcion: data.descripcion,
        nivel: data.nivel,
        estado: data.estado,
        fechaOcurrencia: new Date(data.fechaOcurrencia),
      },
    });

    // Sincronizar pasos de mitigación preservando comentarios existentes
    const pasosNuevos: any[] = data.pasosMitigacion || [];
    const codigosNuevos = new Set(pasosNuevos.map((p) => p.codigo));

    // Eliminar pasos borrados
    for (const ant of previo?.pasosMitigacion || []) {
      if (!codigosNuevos.has(ant.codigo)) {
        await this.prisma.pasoMitigacion.delete({ where: { id: ant.id } });
      }
    }

    // Crear o actualizar pasos vigentes
    for (const p of pasosNuevos) {
      const existe = previo?.pasosMitigacion.find((ant) => ant.codigo === p.codigo);
      if (existe) {
        await this.prisma.pasoMitigacion.update({
          where: { id: existe.id },
          data: {
            descripcion: p.descripcion,
            completada: Boolean(p.completada),
          },
        });
      } else {
        await this.prisma.pasoMitigacion.create({
          data: {
            codigo: p.codigo,
            descripcion: p.descripcion,
            completada: Boolean(p.completada),
            incidenteId: id,
          },
        });
      }
    }

    const cambiosGenerales: string[] = [];
    if (previo && previo.nivel !== incidente.nivel) {
      cambiosGenerales.push(`Se cambió severidad de '${previo.nivel}' a '${incidente.nivel}'`);
    }
    if (previo && previo.estado !== incidente.estado) {
      cambiosGenerales.push(`Se cambió estado de '${previo.estado}' a '${incidente.estado}'`);
    }

    const diffsPasos = this.generarDiffPasos(previo?.pasosMitigacion || [], pasosNuevos);
    const todosCambios = [...cambiosGenerales, ...diffsPasos];
    const resumen =
      todosCambios.length > 0
        ? todosCambios.join('; ')
        : `Se actualizaron los datos generales del incidente '${incidente.codigo}'`;

    await this.prisma.auditLog.create({
      data: {
        usuarioId,
        entidadTipo: 'Incidentes',
        entidadId: incidente.codigo,
        tipoHistorial: 'Incidente',
        accion: `${resumen}.`,
        notaContexto: data.notaContexto || null,
      },
    });

    return incidente;
  }

  async generarReporteANCI(
    incidenteId: number,
    body: {
      tipoReporte: string;
      responsable: string;
      sistemasAfectados: string;
      ioc: string;
      vulnerabilidad: string;
      impacto: string;
      medidas: string;
      notaContexto?: string;
      usuarioId?: number;
    },
  ) {
    const usuarioId = body.usuarioId ? Number(body.usuarioId) : null;
    const inc = await this.prisma.incidente.findUnique({
      where: { id: incidenteId },
      include: {
        reportesGenerados: true,
        pasosMitigacion: true,
      },
    });

    if (!inc) throw new Error('Incidente no encontrado');

    const version = inc.reportesGenerados.length + 1;
    const nombreArchivo = `Reporte_ANCI_${inc.codigo}_v${version}.md`;
    const fechaEmision = new Date().toLocaleString('es-CL');

    const checklistMd =
      inc.pasosMitigacion.length > 0
        ? inc.pasosMitigacion
            .map((p) => `- [${p.completada ? 'x' : ' '}] ${p.descripcion}`)
            .join('\n')
        : '- Sin acciones de mitigación registradas aún.';

    const contenidoMd = `# Reporte de Incidente de Ciberseguridad — ANCI (Ley N° 21.663)

**Código de Incidente:** \`${inc.codigo}\`  
**Versión del Reporte:** \`v${version}.0\`  
**Clasificación del Reporte:** ${body.tipoReporte}  
**Fecha y Hora de Emisión:** ${fechaEmision}  
**Responsable / Oficial Reportante:** ${body.responsable}  

---

## 1. Identificación y Clasificación del Incidente
* **Tipología / Categoría:** ${inc.tipo}
* **Nivel de Severidad / Impacto:** **${inc.nivel.toUpperCase()}**
* **Estado Operacional Actual:** ${inc.estado}
* **Fecha y Hora de Detección / Ocurrencia:** ${new Date(inc.fechaOcurrencia).toLocaleString('es-CL')}
* **Fecha de Registro en Plataforma:** ${new Date(inc.fechaCreacion).toLocaleString('es-CL')}

## 2. Descripción Ejecutiva del Evento
${inc.descripcion}

## 3. Activos y Sistemas Afectados
${body.sistemasAfectados || 'No especificado en esta versión.'}

## 4. Análisis Técnico, Vector de Ataque e Indicadores de Compromiso (IoCs)
* **Vector de Ataque / Vulnerabilidad Explotada:**  
  ${body.vulnerabilidad}

* **Indicadores de Compromiso (IPs, Hashes, Dominios, Cuentas):**  
\`\`\`text
${body.ioc}
\`\`\`

## 5. Evaluación de Impacto Operacional y Continuidad
${body.impacto || 'En evaluación por el equipo de respuesta a incidentes.'}

## 6. Acciones de Contención, Erradicación y Mitigación
### 6.1 Medidas Inmediatas Reportadas
${body.medidas || 'Se aplican protocolos estándar de aislamiento y contención.'}

### 6.2 Estado del Playbook de Mitigación
${checklistMd}

---
*Documento generado automáticamente por el Sistema de Gestión de Cumplimiento Normativo conforme a los lineamientos de notificación de la Agencia Nacional de Ciberseguridad (ANCI).*
`;

    const reporte = await this.prisma.reporteANCI.create({
      data: {
        version,
        estado: body.tipoReporte || 'Emitido',
        archivoUrl: nombreArchivo,
        contenidoMd,
        generadoPorId: usuarioId,
        incidenteId,
      },
    });

    await this.prisma.incidente.update({
      where: { id: incidenteId },
      data: { estadoReporteANCI: `Generado (v${version})` },
    });

    await this.prisma.auditLog.create({
      data: {
        usuarioId,
        entidadTipo: 'Incidentes',
        entidadId: inc.codigo,
        tipoHistorial: 'Reporte ANCI',
        accion: `Se generó el reporte oficial en Markdown '${nombreArchivo}' (${body.tipoReporte}).`,
        notaContexto: body.notaContexto || null,
        archivoVinc: nombreArchivo,
      },
    });

    return reporte;
  }

  async comentarIncidente(incidenteId: number, body: { texto: string; usuarioId?: number }) {
    const autorId = body.usuarioId ? Number(body.usuarioId) : null;
    const inc = await this.prisma.incidente.findUnique({ where: { id: incidenteId } });

    const com = await this.prisma.comentario.create({
      data: {
        texto: body.texto,
        autorId,
        incidenteId,
      },
    });

    if (inc) {
      await this.prisma.auditLog.create({
        data: {
          usuarioId: autorId,
          entidadTipo: 'Incidentes',
          entidadId: inc.codigo,
          tipoHistorial: 'Comentario',
          accion: `Se añadió un comentario al incidente '${inc.codigo}': "${body.texto}".`,
        },
      });
    }

    return com;
  }

  async comentarPasoMitigacion(pasoId: number, body: { texto: string; usuarioId?: number }) {
    const autorId = body.usuarioId ? Number(body.usuarioId) : null;
    const paso = await this.prisma.pasoMitigacion.findUnique({
      where: { id: pasoId },
      include: { incidente: true },
    });

    const com = await this.prisma.comentario.create({
      data: {
        texto: body.texto,
        autorId,
        pasoMitigacionId: pasoId,
      },
    });

    if (paso?.incidente) {
      await this.prisma.auditLog.create({
        data: {
          usuarioId: autorId,
          entidadTipo: 'Incidentes',
          entidadId: paso.incidente.codigo,
          tipoHistorial: 'Comentario',
          accion: `Se comentó el paso de mitigación '${paso.descripcion}': "${body.texto}".`,
        },
      });
    }

    return com;
  }

  async remove(id: number, usuarioId?: number) {
    const incidente = await this.prisma.incidente.update({
      where: { id },
      data: { isActive: false },
    });

    await this.prisma.auditLog.create({
      data: {
        usuarioId: usuarioId ? Number(usuarioId) : null,
        entidadTipo: 'Incidentes',
        entidadId: incidente.codigo,
        tipoHistorial: 'Incidente',
        accion: `Se archivó el incidente '${incidente.codigo}'.`,
      },
    });

    return incidente;
  }
}