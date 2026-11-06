import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class ControlesService {
  constructor(private prisma: PrismaService) {}

  // POST: Crear un nuevo control
  async create(data: any) {
    const control = await this.prisma.control.create({
      data: {
        codigo: data.codigo,
        descripcion: data.descripcion,
        estado: data.estado,
        requiereEnvioANCI: data.requiereEnvioANCI,
        hitos: {
          create: data.hitos?.map((hito: any) => ({
            codigo: hito.codigo,
            descripcion: hito.descripcion,
            implementada: hito.implementada,
            verificada: hito.verificada,
            relacionSiguiente: hito.relacionSiguiente,
            subtareas: {
              create: hito.subtareas?.map((sub: any) => ({
                codigo: sub.codigo,
                descripcion: sub.descripcion,
                implementada: sub.implementada,
                verificada: sub.verificada,
                relacionSiguiente: sub.relacionSiguiente
              })) || []
            }
          })) || []
        }
      },
    });

    await this.prisma.auditLog.create({
      data: {
        entidadTipo: 'Controles',
        entidadId: control.codigo,
        tipoHistorial: 'Regla',
        accion: `Se creó el control normativo '${control.codigo}'.`,
      },
    });

    return control;
  }

  async update(id: number, data: any) {
    const control = await this.prisma.control.update({
      where: { id },
      data: {
        descripcion: data.descripcion,
        estado: data.estado,
        requiereEnvioANCI: data.requiereEnvioANCI,
        hitos: {
          deleteMany: {},
          create: data.hitos?.map((hito: any) => ({
            codigo: hito.codigo,
            descripcion: hito.descripcion,
            implementada: hito.implementada,
            verificada: hito.verificada,
            relacionSiguiente: hito.relacionSiguiente,
            subtareas: {
              create: hito.subtareas?.map((sub: any) => ({
                codigo: sub.codigo,
                descripcion: sub.descripcion,
                implementada: sub.implementada,
                verificada: sub.verificada,
                relacionSiguiente: sub.relacionSiguiente
              })) || []
            }
          })) || []
        }
      },
    });

    await this.prisma.auditLog.create({
      data: {
        entidadTipo: 'Controles',
        entidadId: control.codigo,
        tipoHistorial: 'Regla',
        accion: `Se modificó el control normativo '${control.codigo}'. Estado actual: ${control.estado}.`,
      },
    });

    return control;
  }

  async remove(id: number) {
    const control = await this.prisma.control.update({
      where: { id },
      data: { isActive: false },
    });

    await this.prisma.auditLog.create({
      data: {
        entidadTipo: 'Controles',
        entidadId: control.codigo,
        tipoHistorial: 'Regla',
        accion: `Borrado lógico del control normativo '${control.codigo}'.`,
      },
    });

    return control;
  }

  async findAll() {
    return this.prisma.control.findMany({
      where: { isActive: true }, 
      include: { 
        archivosGenerales: true,
        hitos: {
          include: {
            subtareas: true // <-- Esto asegura que envíe el árbol completo de Hollis Harvard
          }
        }
      },
    });
  }

  async findOne(id: number) {
    return this.prisma.control.findUnique({
      where: { id }, // Ahora busca por ID Numérico
      include: { hitos: true, archivosGenerales: true },
    });
  }

}