import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { DocumentacionService } from './documentacion.service';

@Controller('documentacion')
export class DocumentacionController {
  constructor(private readonly documentacionService: DocumentacionService) {}

  @Post()
  create(@Body() createDto: any) {
    return this.documentacionService.create(createDto);
  }

  @Get()
  findAll() {
    return this.documentacionService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.documentacionService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateDto: any) {
    return this.documentacionService.update(+id, updateDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.documentacionService.remove(+id);
  }
}