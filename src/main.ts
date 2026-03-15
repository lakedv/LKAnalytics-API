import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';
import { ValidationPipe } from '@nestjs/common';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const configService = app.get(ConfigService);

  const port = configService.get<number>('PORT') ?? 3000;
  const globalPrefix = configService.get<string>('GLOBAL_PREFIX') ?? 'api';

  const config = new DocumentBuilder()
    .setTitle('Report API')
    .setDescription('API para procesamiento y visualización de reportes Excel')
    .setVersion('1.0')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  app.setGlobalPrefix(globalPrefix);

  app.useGlobalFilters(new GlobalExceptionFilter());

  app.enableCors();

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  await app.listen(port);

  const url = `http://localhost:${port}/${globalPrefix}`;

  console.log('--------------------------------------------------');
  console.log('🚀 LK Analytics API is running');
  console.log(`🌐 Server URL: ${url}`);
  console.log('');
  console.log('📌 Available Endpoints:');
  console.log(`POST   ${url}/report/upload`);
  console.log(`GET    ${url}/report/:period`);
  console.log(`GET    ${url}/report/health`);
  console.log('--------------------------------------------------');
}

bootstrap().catch((err) => {
  console.error('Error during bootstrap', err);
  process.exit(1);
});
