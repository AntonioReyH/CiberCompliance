import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  // Habilitar CORS para permitir que el frontend de React se conecte
  app.enableCors({
    origin: '*', // En producción aquí va la URL de tu frontend
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
  });

  // Cambiamos el puerto al 3001 para que no choque con tu frontend
  await app.listen(3001);
  console.log('🚀 Backend corriendo en http://localhost:3001');
}
bootstrap();