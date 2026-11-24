import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards } from '@nestjs/common';
import { IncidentesService } from './incidentes.service';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/guards/permissions.decorator';

@Controller('incidentes')
@UseGuards(PermissionsGuard)
export class IncidentesController {
  constructor(private readonly incidentesService: IncidentesService) {}

  @Post(':id/reporte-anci')
  @RequirePermissions('INCIDENTES_REPORTE_ANCI')
  generarReporteANCI(@Param('id') id: string, @Body() body: any) {
    return this.incidentesService.generarReporteANCI(+id, body);
  }

  @Post(':id/comentarios')
  @RequirePermissions('INCIDENTES_LEER')
  comentarIncidente(@Param('id') id: string, @Body() body: { texto: string; usuarioId?: number }) {
    return this.incidentesService.comentarIncidente(+id, body);
  }

  @Post('pasos/:pasoId/comentarios')
  @RequirePermissions('INCIDENTES_MITIGAR')
  comentarPaso(@Param('pasoId') pasoId: string, @Body() body: { texto: string; usuarioId?: number }) {
    return this.incidentesService.comentarPasoMitigacion(+pasoId, body);
  }

  @Post()
  @RequirePermissions('INCIDENTES_MITIGAR')
  create(@Body() createDto: any) {
    return this.incidentesService.create(createDto);
  }

  @Get()
  @RequirePermissions('INCIDENTES_LEER')
  findAll() {
    return this.incidentesService.findAll();
  }

  @Get(':id')
  @RequirePermissions('INCIDENTES_LEER')
  findOne(@Param('id') id: string) {
    return this.incidentesService.findOne(+id);
  }

  @Patch(':id')
  @RequirePermissions('INCIDENTES_MITIGAR')
  update(@Param('id') id: string, @Body() updateDto: any) {
    return this.incidentesService.update(+id, updateDto);
  }

  @Delete(':id')
  @RequirePermissions('INCIDENTES_MITIGAR')
  remove(@Param('id') id: string) {
    return this.incidentesService.remove(+id);
  }
}