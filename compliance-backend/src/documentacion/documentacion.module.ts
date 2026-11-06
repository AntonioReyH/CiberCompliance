import { Module } from '@nestjs/common';
import { DocumentacionService } from './documentacion.service';
import { DocumentacionController } from './documentacion.controller';
import { PrismaService } from '../prisma.service';

@Module({
  controllers: [DocumentacionController],
  providers: [DocumentacionService, PrismaService],
})
export class DocumentacionModule {}