import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Configuração do Kafka como microserviço CONSUMIDOR
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.KAFKA,
    options: {
      client: {
        clientId: 'notifications-service',
        brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
      },
      consumer: {
        groupId: 'notifications-service-consumer',
      },
    },
  });

  // Validação global
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.enableCors();

  // Iniciar microserviços (Kafka consumer)
  await app.startAllMicroservices();

  const port = process.env.PORT || 3004;
  await app.listen(port);

  console.log(`🔔 Notifications Service is running on port ${port}`);
  console.log(`📡 Kafka consumer listening for events...`);
}

bootstrap();
