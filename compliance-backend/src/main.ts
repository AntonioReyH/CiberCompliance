// src/main.ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  // Crea la instancia de la aplicación basándose en el módulo principal
  const app = await NestFactory.create(AppModule);
  
  // Es una buena práctica habilitar CORS si luego conectas un Frontend
  app.enableCors();
  
  // El servidor escuchará en el puerto 3000
  await app.listen(3000);
  console.log('Servidor de Compliance corriendo en: http://localhost:3000');
}
bootstrap();