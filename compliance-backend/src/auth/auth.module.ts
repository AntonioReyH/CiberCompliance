
// src/auth/auth.module.ts
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { JwtStrategy } from './jwt.strategy';

@Module({
  imports: [
    PassportModule,

    JwtModule.register({
      secret: 'super-secreto-ciberseguridad',
      signOptions: { expiresIn: '1h' }, // El token dura 1 hora
    }),
  ],
  providers: [JwtStrategy], 
  exports: [JwtModule],     
})
export class AuthModule {}