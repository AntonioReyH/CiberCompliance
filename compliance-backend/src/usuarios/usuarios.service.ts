import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class UsuariosService {
  constructor(private prisma: PrismaService) {}

  async create(data: any) {
    return this.prisma.usuario.create({
      data: {
        codigo: data.codigo,
        nombre: data.nombre,
        email: data.email,
        passwordHash: data.passwordHash || 'temp_hash',
        mfaActivo: data.mfa || false,
        estado: data.estado || 'Activo',
        policyId: Number(data.policyId) || 1, // Enlace con la tabla Policy
      },
    });
  }

  async findAll() {
    return this.prisma.usuario.findMany({
      where: { isActive: true },
      include: { policy: true },
      orderBy: { createdAt: 'desc' }
    });
  }

  async findOne(id: number) {
    return this.prisma.usuario.findUnique({
      where: { id },
      include: { policy: true },
    });
  }

  async update(id: number, data: any) {
    return this.prisma.usuario.update({
      where: { id },
      data: {
        nombre: data.nombre,
        email: data.email,
        mfaActivo: data.mfa,
        estado: data.estado,
        policyId: Number(data.policyId),
      },
    });
  }

  async remove(id: number) {
    return this.prisma.usuario.update({
      where: { id },
      data: { isActive: false },
    });
  }
}