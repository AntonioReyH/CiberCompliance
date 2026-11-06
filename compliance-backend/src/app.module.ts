// src/app.module.ts
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AuthModule } from './auth/auth.module';
import { CaslAbilityFactory } from './casl/casl-ability.factory';
import { PrismaService } from './prisma.service';
import { ControlesModule } from './controles/controles.module';
import { IncidentesModule } from './incidentes/incidentes.module';
import { DocumentacionModule } from './documentacion/documentacion.module';
import { UsuariosModule } from './usuarios/usuarios.module';
import { LogsModule } from './logs/logs.module';

@Module({
  imports: [AuthModule, ControlesModule, IncidentesModule, DocumentacionModule, UsuariosModule, LogsModule], // Modulo de autenticacion
  controllers: [AppController],
  providers: [CaslAbilityFactory, PrismaService], // fabrica de permisos y prisma
  exports: [PrismaService], // Exportamos el servicio de Prisma para que pueda ser inyectado en otros modulos
})
export class AppModule {}