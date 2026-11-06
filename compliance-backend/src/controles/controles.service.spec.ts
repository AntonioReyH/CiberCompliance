import { Test, TestingModule } from '@nestjs/testing';
import { ControlesService } from './controles.service';

describe('ControlesService', () => {
  let service: ControlesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ControlesService],
    }).compile();

    service = module.get<ControlesService>(ControlesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
