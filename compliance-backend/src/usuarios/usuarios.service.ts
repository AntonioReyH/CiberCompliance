import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class UsuariosService {
  constructor(private prisma: PrismaService) {}

  // --- USUARIOS ---
  async create(data: any) {
    const usuario = await this.prisma.usuario.create({
      data: {
        codigo: data.codigo,
        nombre: data.nombre,
        email: data.email,
        passwordHash: data.passwordHash || 'temp_hash',
        estado: data.estado || 'Activo',
        policyId: Number(data.policyId) || 1,
      },
      include: { policy: true },
    });

    await this.prisma.auditLog.create({
      data: {
        entidadTipo: 'Usuarios',
        entidadId: usuario.codigo,
        tipoHistorial: 'Acceso',
        accion: `Se creó la cuenta de usuario '${usuario.nombre}' (${usuario.email}) con política '${usuario.policy.nombre}'.`,
        notaContexto: data.notaContexto || null,
      },
    });

    return usuario;
  }

  async findAll() {
    const usuarios = await this.prisma.usuario.findMany({
      where: { isActive: true },
      include: { policy: true },
      orderBy: { createdAt: 'desc' },
    });

    const logs = await this.prisma.auditLog.findMany({
      where: { entidadTipo: 'Usuarios' },
      include: { usuario: { select: { nombre: true } } },
      orderBy: { timestamp: 'desc' },
    });

    return usuarios.map((u) => ({
      ...u,
      logs: logs
        .filter((l) => l.entidadId === u.codigo)
        .map((l) => ({
          fecha: new Date(l.timestamp).toLocaleString('es-CL'),
          usuario: l.usuario?.nombre || 'Admin_Sistema',
          accion: l.accion,
          notaContexto: l.notaContexto,
        })),
    }));
  }

  async findOne(id: number) {
    return this.prisma.usuario.findUnique({
      where: { id },
      include: { policy: true },
    });
  }

  async update(id: number, data: any) {
    const usuario = await this.prisma.usuario.update({
      where: { id },
      data: {
        nombre: data.nombre,
        email: data.email,
        estado: data.estado,
        policyId: Number(data.policyId),
      },
      include: { policy: true },
    });

    await this.prisma.auditLog.create({
      data: {
        entidadTipo: 'Usuarios',
        entidadId: usuario.codigo,
        tipoHistorial: 'Acceso',
        accion: `Se actualizó el perfil de '${usuario.nombre}'. Estado: ${usuario.estado}, Política: ${usuario.policy.nombre}.`,
        notaContexto: data.notaContexto || null,
      },
    });

    return usuario;
  }

  async registrarAcceso(id: number) {
    return this.prisma.usuario.update({
      where: { id },
      data: { ultimoAcceso: new Date() },
    });
  }

  async remove(id: number) {
    const usuario = await this.prisma.usuario.update({
      where: { id },
      data: { isActive: false },
    });

    await this.prisma.auditLog.create({
      data: {
        entidadTipo: 'Usuarios',
        entidadId: usuario.codigo,
        tipoHistorial: 'Acceso',
        accion: `Se desactivó y archivó la cuenta de usuario '${usuario.nombre}'.`,
      },
    });

    return usuario;
  }

  // --- POLICIES ---
  async findAllPolicies() {
    return this.prisma.policy.findMany({
      where: { isActive: true },
      orderBy: { id: 'asc' },
    });
  }

  async createPolicy(data: any) {
    return this.prisma.policy.create({
      data: {
        codigo: data.codigo,
        nombre: data.nombre,
        descripcion: data.descripcion || '',
        capacidades: data.capacidades || [],
      },
    });
  }

  async updatePolicy(id: number, data: any) {
    return this.prisma.policy.update({
      where: { id },
      data: {
        nombre: data.nombre,
        descripcion: data.descripcion,
        capacidades: data.capacidades,
      },
    });
  }

  async archivePolicy(id: number) {
    return this.prisma.policy.update({
      where: { id },
      data: { isActive: false },
    });
  }
}