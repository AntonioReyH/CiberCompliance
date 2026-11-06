import { Module } from '@nestjs/common';
import { ControlesService } from './controles.service';
import { ControlesController } from './controles.controller';
import { PrismaService } from '../prisma.service'; // <-- 1. Importamos el servicio de base de datos

@Module({
  controllers: [ControlesController],
  providers: [
    ControlesService, 
    PrismaService // <-- 2. Lo inyectamos en esta "caja" (módulo)
  ],
})
export class ControlesModule {}