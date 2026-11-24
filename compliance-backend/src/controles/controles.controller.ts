import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards } from '@nestjs/common';
import { ControlesService } from './controles.service';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/guards/permissions.decorator';

@Controller('controles')
@UseGuards(PermissionsGuard)
export class ControlesController {
  constructor(private readonly controlesService: ControlesService) {}

  // --- AUTOEVALUACIONES ---
  @Get('evaluaciones/all')
  @RequirePermissions('MATRIZ_LEER')
  findAllEvaluaciones() {
    return this.controlesService.findAllEvaluaciones();
  }

  @Post('evaluaciones')
  @RequirePermissions('MATRIZ_EDITAR_ARBOL')
  createEvaluacion(@Body() body: any) {
    return this.controlesService.createEvaluacion(body);
  }

  @Patch('evaluaciones/:id')
  @RequirePermissions('MATRIZ_EJECUTAR')
  updateEvaluacion(@Param('id') id: string, @Body() body: any) {
    return this.controlesService.updateEvaluacion(+id, body);
  }

  @Delete('evaluaciones/:id')
  @RequirePermissions('MATRIZ_EDITAR_ARBOL')
  removeEvaluacion(@Param('id') id: string) {
    return this.controlesService.removeEvaluacion(+id);
  }

  @Post('evaluaciones/:id/comentarios')
  @RequirePermissions('MATRIZ_LEER')
  comentarEvaluacion(@Param('id') id: string, @Body() body: { texto: string; usuarioId?: number }) {
    return this.controlesService.agregarComentarioGeneral({ evaluacionId: +id }, body);
  }

  // --- SINCRONIZACIÓN Y ASOCIACIONES ---
  @Post('sincronizar')
  @RequirePermissions('MATRIZ_EDITAR_ARBOL')
  sincronizar(@Body() body: { cambios: any[]; notaContexto?: string; usuarioId?: number }) {
    return this.controlesService.sincronizarControles(body);
  }

  @Post(':id/archivos')
  @RequirePermissions('MATRIZ_EJECUTAR')
  adjuntarArchivo(@Param('id') id: string, @Body() body: { nombre: string; fileUrl: string; usuarioId?: number }) {
    return this.controlesService.adjuntarArchivoControl(+id, body);
  }

  @Post(':id/normas')
  @RequirePermissions('MATRIZ_EDITAR_ARBOL')
  asociarNorma(@Param('id') id: string, @Body() body: { normaId: number; usuarioId?: number }) {
    return this.controlesService.asociarNormaControl(+id, Number(body.normaId), body.usuarioId);
  }

  @Delete(':id/normas/:normaId')
  @RequirePermissions('MATRIZ_EDITAR_ARBOL')
  desvincularNorma(@Param('id') id: string, @Param('normaId') normaId: string) {
    return this.controlesService.desvincularNormaControl(+id, +normaId);
  }

  @Post(':id/comentarios')
  @RequirePermissions('MATRIZ_LEER')
  comentarControl(@Param('id') id: string, @Body() body: { texto: string; usuarioId?: number }) {
    return this.controlesService.agregarComentarioGeneral({ controlId: +id }, body);
  }

  // --- CONTROLES CRUD ---
  @Post()
  @RequirePermissions('MATRIZ_EDITAR_ARBOL')
  create(@Body() createDto: any) {
    return this.controlesService.create(createDto);
  }

  @Get()
  @RequirePermissions('MATRIZ_LEER')
  findAll() {
    return this.controlesService.findAll();
  }

  @Get(':id')
  @RequirePermissions('MATRIZ_LEER')
  findOne(@Param('id') id: string) {
    return this.controlesService.findOne(+id);
  }

  @Patch(':id')
  @RequirePermissions('MATRIZ_EJECUTAR')
  update(@Param('id') id: string, @Body() updateDto: any) {
    return this.controlesService.update(+id, updateDto);
  }

  @Delete(':id')
  @RequirePermissions('MATRIZ_EDITAR_ARBOL')
  remove(@Param('id') id: string) {
    return this.controlesService.remove(+id);
  }
}