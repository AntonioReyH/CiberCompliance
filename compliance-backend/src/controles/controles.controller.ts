import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { ControlesService } from './controles.service';

@Controller('controles')
export class ControlesController {
  constructor(private readonly controlesService: ControlesService) {}

  @Post()
  create(@Body() createControleDto: any) {
    return this.controlesService.create(createControleDto);
  }

  @Get()
  findAll() {
    return this.controlesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.controlesService.findOne(+id); // El + lo convierte a Number
  }

  // AQUÍ ESTÁ EL UPDATE (PATCH)
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateControleDto: any) {
    return this.controlesService.update(+id, updateControleDto); 
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.controlesService.remove(+id); 
  }
}