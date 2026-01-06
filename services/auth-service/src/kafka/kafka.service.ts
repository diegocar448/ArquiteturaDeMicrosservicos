import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';
import { v4 as uuidv4 } from 'uuid';

// Kafka Topics
export const KAFKA_TOPICS = {
  USER_REGISTERED: 'user.registered',
} as const;

export interface KafkaEvent<T = unknown> {
  eventId: string;
  eventType: string;
  timestamp: Date;
  payload: T;
}

export interface UserRegisteredEvent {
  userId: string;
  email: string;
  name: string;
}

@Injectable()
export class KafkaService implements OnModuleInit {
  constructor(
    @Inject('KAFKA_SERVICE') private readonly kafkaClient: ClientKafka,
  ) {}

  async onModuleInit() {
    // Conectar ao Kafka ao inicializar o módulo
    await this.kafkaClient.connect();
    console.log('📡 Kafka producer connected');
  }

  async emitUserRegistered(data: UserRegisteredEvent): Promise<void> {
    const event: KafkaEvent<UserRegisteredEvent> = {
      eventId: uuidv4(),
      eventType: KAFKA_TOPICS.USER_REGISTERED,
      timestamp: new Date(),
      payload: data,
    };

    this.kafkaClient.emit(KAFKA_TOPICS.USER_REGISTERED, {
      key: data.userId,
      value: JSON.stringify(event),
    });

    console.log(`📤 Event emitted: ${KAFKA_TOPICS.USER_REGISTERED}`, event);
  }
}
