import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { LogsService } from './logs.service';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/guards/permissions.decorator';

@Controller('logs')
@UseGuards(PermissionsGuard)
export class LogsController {
  constructor(private readonly logsService: LogsService) {}

  @Post()
  create(@Body() createDto: any) {
    return this.logsService.create(createDto);
  }

  @Get()
  @RequirePermissions('AUDITORIA_VER_LOGS')
  findAll() {
    return this.logsService.findAll();
  }

  @Get('verificar')
  verificarIntegridad() {
    return this.logsService.verificarCadena();
  }
}
