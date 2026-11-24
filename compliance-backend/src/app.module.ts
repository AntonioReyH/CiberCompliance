import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaService } from './prisma.service';
import { AuthModule } from './auth/auth.module';
import { DocumentacionModule } from './documentacion/documentacion.module';
import { ControlesModule } from './controles/controles.module';
import { IncidentesModule } from './incidentes/incidentes.module';
import { UsuariosModule } from './usuarios/usuarios.module';
import { LogsModule } from './logs/logs.module';
import { NotificacionesModule } from './notificaciones/notificaciones.module';

@Module({
  imports: [
    JwtModule.register({
      global: true,
      secret: 'SUPER_CLAVE_SECRETA_TITULO_2026',
      signOptions: { expiresIn: '8h' },
    }),
    AuthModule,
    DocumentacionModule,
    ControlesModule,
    IncidentesModule,
    UsuariosModule,
    LogsModule,
    NotificacionesModule,
  ],
  controllers: [AppController],
  providers: [AppService, PrismaService],
})
export class AppModule {}