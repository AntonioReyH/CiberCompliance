import { Test, TestingModule } from '@nestjs/testing';
import { ControlesController } from './controles.controller';
import { ControlesService } from './controles.service';

describe('ControlesController', () => {
  let controller: ControlesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ControlesController],
      providers: [ControlesService],
    }).compile();

    controller = module.get<ControlesController>(ControlesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
