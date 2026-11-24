import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards } from '@nestjs/common';
import { UsuariosService } from './usuarios.service';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/guards/permissions.decorator';

@Controller('usuarios')
@UseGuards(PermissionsGuard)
export class UsuariosController {
  constructor(private readonly usuariosService: UsuariosService) {}

  // --- POLICIES ---
  @Get('policies/all')
  @RequirePermissions('USUARIOS_GESTIONAR')
  findAllPolicies() {
    return this.usuariosService.findAllPolicies();
  }

  @Post('policies')
  @RequirePermissions('USUARIOS_GESTIONAR')
  createPolicy(@Body() body: any) {
    return this.usuariosService.createPolicy(body);
  }

  @Patch('policies/:id')
  @RequirePermissions('USUARIOS_GESTIONAR')
  updatePolicy(@Param('id') id: string, @Body() body: any) {
    return this.usuariosService.updatePolicy(+id, body);
  }

  @Delete('policies/:id')
  @RequirePermissions('USUARIOS_GESTIONAR')
  archivePolicy(@Param('id') id: string) {
    return this.usuariosService.archivePolicy(+id);
  }

  // --- USUARIOS ---
  @Post()
  @RequirePermissions('USUARIOS_GESTIONAR')
  create(@Body() createDto: any) {
    return this.usuariosService.create(createDto);
  }

  @Get()
  findAll() {
    // Se deja abierto a usuarios autenticados para asignar notificaciones en el Dashboard
    return this.usuariosService.findAll();
  }

  @Get(':id')
  @RequirePermissions('USUARIOS_GESTIONAR')
  findOne(@Param('id') id: string) {
    return this.usuariosService.findOne(+id);
  }

  @Patch(':id')
  @RequirePermissions('USUARIOS_GESTIONAR')
  update(@Param('id') id: string, @Body() updateDto: any) {
    return this.usuariosService.update(+id, updateDto);
  }

  @Patch(':id/acceso')
  registrarAcceso(@Param('id') id: string) {
    return this.usuariosService.registrarAcceso(+id);
  }

  @Delete(':id')
  @RequirePermissions('USUARIOS_GESTIONAR')
  remove(@Param('id') id: string) {
    return this.usuariosService.remove(+id);
  }
}