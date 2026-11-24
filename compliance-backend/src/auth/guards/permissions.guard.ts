import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma.service';
import { PERMISSIONS_KEY } from './permissions.decorator';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private jwtService: JwtService,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    // Si la ruta no exige capacidades específicas, permitir paso
    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Token de sesión no proporcionado.');
    }

    const token = authHeader.split(' ')[1];
    let payload: any;
    try {
      payload = this.jwtService.verify(token, {
        secret: 'SUPER_CLAVE_SECRETA_TITULO_2026',
      });
    } catch {
      throw new UnauthorizedException('Token inválido o expirado.');
    }

    // Consultamos la Policy actual en BD para aplicar cambios en tiempo real
    const usuario = await this.prisma.usuario.findUnique({
      where: { id: Number(payload.sub) },
      include: { policy: true },
    });

    if (!usuario || !usuario.isActive || usuario.estado !== 'Activo') {
      throw new ForbiddenException('Cuenta de usuario desactivada o bloqueada.');
    }

    const capacidadesUsuario = Array.isArray(usuario.policy?.capacidades)
      ? (usuario.policy.capacidades as string[])
      : [];

    const tienePermiso = requiredPermissions.every((perm) =>
      capacidadesUsuario.includes(perm),
    );

    if (!tienePermiso) {
      throw new ForbiddenException(
        `Tu política (${usuario.policy.nombre}) no tiene permiso para ejecutar esta acción.`,
      );
    }

    request.user = usuario;
    return true;
  }
}