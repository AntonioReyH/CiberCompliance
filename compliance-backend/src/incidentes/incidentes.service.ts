import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class IncidentesService {
  constructor(private prisma: PrismaService) {}

  async create(data: any) {
    const incidente = await this.prisma.incidente.create({
      data: {
        codigo: data.codigo,
        tipo: data.tipo,
        descripcion: data.descripcion,
        nivel: data.nivel,
        estado: data.estado,
        fechaOcurrencia: new Date(data.fechaOcurrencia),
        estadoReporteANCI: data.reportesGenerados?.length > 0 ? 'Generado' : 'No Generado',
        pasosMitigacion: {
          create: data.pasosMitigacion?.map((paso: any) => ({
            codigo: paso.codigo,
            descripcion: paso.descripcion,
            completada: paso.completada,
          })) || []
        }
      },
    });

    await this.prisma.auditLog.create({
      data: {
        entidadTipo: 'Incidentes',
        entidadId: incidente.codigo,
        tipoHistorial: 'Regla',
        accion: `Se declaró el incidente '${incidente.codigo}' (${incidente.tipo}). Nivel: ${incidente.nivel}.`,
      },
    });

    return incidente;
  }

  async update(id: number, data: any) {
    const incidente = await this.prisma.incidente.update({
      where: { id },
      data: {
        tipo: data.tipo,
        descripcion: data.descripcion,
        nivel: data.nivel,
        estado: data.estado,
        fechaOcurrencia: new Date(data.fechaOcurrencia),
        pasosMitigacion: {
          deleteMany: {},
          create: data.pasosMitigacion?.map((paso: any) => ({
            codigo: paso.codigo,
            descripcion: paso.descripcion,
            completada: paso.completada,
          })) || []
        }
      },
    });

    await this.prisma.auditLog.create({
      data: {
        entidadTipo: 'Incidentes',
        entidadId: incidente.codigo,
        tipoHistorial: 'Regla',
        accion: `Se actualizó el incidente '${incidente.codigo}'. Estado: ${incidente.estado}.`,
      },
    });

    return incidente;
  }

  async remove(id: number) {
    const incidente = await this.prisma.incidente.update({
      where: { id },
      data: { isActive: false },
    });

    await this.prisma.auditLog.create({
      data: {
        entidadTipo: 'Incidentes',
        entidadId: incidente.codigo,
        tipoHistorial: 'Regla',
        accion: `Borrado lógico del incidente '${incidente.codigo}'.`,
      },
    });

    return incidente;
  }

  async findAll() {
    return this.prisma.incidente.findMany({
      where: { isActive: true },
      include: { pasosMitigacion: true, reportesGenerados: true },
      orderBy: { fechaCreacion: 'desc' }
    });
  }

  async findOne(id: number) {
    return this.prisma.incidente.findUnique({
      where: { id },
      include: { pasosMitigacion: true, reportesGenerados: true },
    });
  }
}