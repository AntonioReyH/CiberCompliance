// src/app.module.ts
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AuthModule } from './auth/auth.module';
import { CaslAbilityFactory } from './casl/casl-ability.factory';

@Module({
  imports: [AuthModule], // Importamos el módulo de autenticación que creamos
  controllers: [AppController],
  providers: [CaslAbilityFactory], // Proveemos la fábrica de permisos
})
export class AppModule {}