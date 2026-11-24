import { Controller, Get, Post, Body, Patch, Param, Query } from '@nestjs/common';
import { NotificacionesService } from './notificaciones.service';

@Controller('notificaciones')
export class NotificacionesController {
  constructor(private readonly notificacionesService: NotificacionesService) {}

  @Post()
  create(@Body() createDto: any) {
    return this.notificacionesService.create(createDto);
  }

  @Get()
  findAll(@Query('usuarioId') usuarioId?: string) {
    return this.notificacionesService.findAll(usuarioId ? +usuarioId : undefined);
  }

  @Patch(':id/completar')
  completar(
    @Param('id') id: string,
    @Body() body: { notaCompletacion?: string; usuarioId?: number },
  ) {
    return this.notificacionesService.completar(+id, body);
  }
}