import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { IncidentesService } from './incidentes.service';

@Controller('incidentes')
export class IncidentesController {
  constructor(private readonly incidentesService: IncidentesService) {}

  @Post()
  create(@Body() createIncidenteDto: any) {
    return this.incidentesService.create(createIncidenteDto);
  }

  @Get()
  findAll() {
    return this.incidentesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.incidentesService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateIncidenteDto: any) {
    return this.incidentesService.update(+id, updateIncidenteDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.incidentesService.remove(+id);
  }
}