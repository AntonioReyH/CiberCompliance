import { Controller, Get, Post, Body } from '@nestjs/common';
import { LogsService } from './logs.service';

@Controller('logs')
export class LogsController {
  constructor(private readonly logsService: LogsService) {}

  @Post()
  create(@Body() createDto: any) {
    return this.logsService.create(createDto);
  }

  @Get()
  findAll() {
    return this.logsService.findAll();
  }
}