import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';
import { v4 as uuidv4 } from 'uuid';

// Kafka Topics
export const KAFKA_TOPICS = {
  ORDER_CREATED: 'order.created',
  ORDER_UPDATED: 'order.updated',
} as const;

export interface KafkaEvent<T = unknown> {
  eventId: string;
  eventType: string;
  timestamp: Date;
  payload: T;
}

export interface OrderCreatedEvent {
  orderId: string;
  userId: string;
  totalAmount: number;
  itemsCount: number;
  shippingAddress: string;
}

export interface OrderStatusUpdatedEvent {
  orderId: string;
  userId: string;
  previousStatus: string;
  newStatus: string;
}

@Injectable()
export class KafkaService implements OnModuleInit {
  constructor(
    @Inject('KAFKA_SERVICE') private readonly kafkaClient: ClientKafka,
  ) {}

  async onModuleInit() {
    await this.kafkaClient.connect();
    console.log('📡 Kafka producer connected');
  }

  async emitOrderCreated(data: OrderCreatedEvent): Promise<void> {
    const event: KafkaEvent<OrderCreatedEvent> = {
      eventId: uuidv4(),
      eventType: KAFKA_TOPICS.ORDER_CREATED,
      timestamp: new Date(),
      payload: data,
    };

    this.kafkaClient.emit(KAFKA_TOPICS.ORDER_CREATED, {
      key: data.orderId,
      value: JSON.stringify(event),
    });

    console.log(`📤 Event emitted: ${KAFKA_TOPICS.ORDER_CREATED}`, event);
  }

  async emitOrderStatusUpdated(data: OrderStatusUpdatedEvent): Promise<void> {
    const event: KafkaEvent<OrderStatusUpdatedEvent> = {
      eventId: uuidv4(),
      eventType: KAFKA_TOPICS.ORDER_UPDATED,
      timestamp: new Date(),
      payload: data,
    };

    this.kafkaClient.emit(KAFKA_TOPICS.ORDER_UPDATED, {
      key: data.orderId,
      value: JSON.stringify(event),
    });

    console.log(`📤 Event emitted: ${KAFKA_TOPICS.ORDER_UPDATED}`, event);
  }
}
