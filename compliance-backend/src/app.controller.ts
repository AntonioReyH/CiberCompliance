import { Controller, Get, Post, Body, UseGuards, Request, ForbiddenException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { CaslAbilityFactory, Action } from './casl/casl-ability.factory';
import { AuthGuard } from '@nestjs/passport';

@Controller('api')
export class AppController {
  constructor(
    private jwtService: JwtService,
    private caslAbilityFactory: CaslAbilityFactory
  ) {}

  // Fíjate en la mayúscula de @Post y los paréntesis
  @Post('auth/login')
  login(@Body() body: { username: string; role: string }) {
    const payload = { sub: 1, username: body.username, role: body.role };
    return {
      access_token: this.jwtService.sign(payload, { secret: 'super-secreto-ciberseguridad' }),
      role_asignado: body.role
    };
  }

  // Fíjate en la mayúscula de @Get y los paréntesis
  @Get('leyes/marcos')
  obtenerLeyes() {
    return { 
      status: 200, 
      mensaje: 'Ley Marco de Ciberseguridad 21.663 cargada. (Acceso Público)' 
    };
  }

  @UseGuards(AuthGuard('jwt'))
  @Post('incidentes/reportar')
  reportarIncidente(@Request() req: any) { // SOLUCIÓN: Agregamos ": any" al parámetro req
    const user = req.user; 
    
    const ability = this.caslAbilityFactory.createForUser(user);

    if (ability.can(Action.Create, 'Incidente')) {
      return { 
        status: 201, 
        mensaje: `Incidente reportado exitosamente por ${user.username} (${user.role}).` 
      };
    } else {
      throw new ForbiddenException(
        `El rol ${user.role} no tiene permisos para crear incidentes de ciberseguridad.`
      );
    }
  }
}