import {
  Controller, Get, Post, Body, Patch, Param, Delete,
  UseInterceptors, UploadedFile, UseGuards
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { DocumentacionService } from './documentacion.service';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/guards/permissions.decorator';

@Controller('documentacion')
@UseGuards(PermissionsGuard)
export class DocumentacionController {
  constructor(private readonly documentacionService: DocumentacionService) {}

  @Post('upload')
  @RequirePermissions('NORMAS_EDITAR')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './uploads',
        filename: (_req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(null, `${uniqueSuffix}${extname(file.originalname)}`);
        },
      }),
    }),
  )
  uploadPdf(@UploadedFile() file: Express.Multer.File) {
    return {
      nombre: file.originalname,
      fileUrl: `http://localhost:3001/uploads/${file.filename}`,
    };
  }

  @Post('sincronizar')
  @RequirePermissions('LEYES_EDITAR')
  sincronizar(@Body() body: { cambios: any[]; notaContexto?: string; usuarioId?: number }) {
    return this.documentacionService.sincronizarOficial(body);
  }

  @Post(':id/comentarios')
  agregarComentario(
    @Param('id') id: string,
    @Body() body: { texto: string; usuarioId?: number },
  ) {
    return this.documentacionService.agregarComentario(+id, body);
  }

  @Delete('comentarios/:comentarioId')
  @RequirePermissions('NORMAS_EDITAR')
  eliminarComentario(@Param('comentarioId') comentarioId: string) {
    return this.documentacionService.eliminarComentario(+comentarioId);
  }

  @Post()
  @RequirePermissions('NORMAS_EDITAR')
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
  @RequirePermissions('NORMAS_EDITAR')
  update(@Param('id') id: string, @Body() updateDto: any) {
    return this.documentacionService.update(+id, updateDto);
  }

  @Delete(':id')
  @RequirePermissions('NORMAS_EDITAR')
  remove(@Param('id') id: string) {
    return this.documentacionService.remove(+id);
  }
}