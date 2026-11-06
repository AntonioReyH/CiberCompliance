import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class DocumentacionService {
  constructor(private prisma: PrismaService) {}

  async create(data: any) {
    return this.prisma.norma.create({
      data: {
        codigo: data.codigo,
        titulo: data.titulo,
        descripcion: data.descripcion,
        tipo: data.tipo,
        estado: data.estado || 'Vigente',
        versionActual: data.versionActual || '1.0',
        archivos: {
          create: data.archivos?.map((a: any) => ({
            codigo: a.codigo,
            nombre: a.nombre,
            fileUrl: a.fileUrl || 'path/to/pdf',
            isArchived: a.eliminado || false
          })) || []
        },
        comentarios: {
          create: data.notas?.map((n: any) => ({
            codigo: n.codigo,
            texto: n.texto
          })) || []
        }
      },
    });
  }

  async findAll() {
    return this.prisma.norma.findMany({
      where: { isActive: true },
      include: { archivos: true, comentarios: true },
      orderBy: { createdAt: 'desc' }
    });
  }

  async findOne(id: number) {
    return this.prisma.norma.findUnique({
      where: { id },
      include: { archivos: true, comentarios: true },
    });
  }

  async update(id: number, data: any) {
    return this.prisma.norma.update({
      where: { id },
      data: {
        titulo: data.titulo,
        descripcion: data.descripcion,
        estado: data.estado,
        versionActual: data.versionActual,
        archivos: {
          deleteMany: {},
          create: data.archivos?.map((a: any) => ({
            codigo: a.codigo,
            nombre: a.nombre,
            fileUrl: a.fileUrl || 'path/to/pdf',
            isArchived: a.eliminado || false
          })) || []
        },
        comentarios: {
          deleteMany: {},
          create: data.notas?.map((n: any) => ({
            codigo: n.codigo,
            texto: n.texto
          })) || []
        }
      },
    });
  }

  async remove(id: number) {
    return this.prisma.norma.update({
      where: { id },
      data: { isActive: false },
    });
  }
}