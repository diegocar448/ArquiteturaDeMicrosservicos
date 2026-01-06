import { Controller } from '@nestjs/common';
import { EventPattern, Payload, Ctx, KafkaContext } from '@nestjs/microservices';
import { NotificationsService } from './notifications.service';

// Este controller ESCUTA eventos do Kafka
@Controller()
export class KafkaConsumerController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @EventPattern('order.created')
  async handleOrderCreated(
    @Payload() message: any,
    @Ctx() context: KafkaContext,
  ) {
    console.log('📥 Received order.created event');
    const originalMessage = context.getMessage();
    const value =
      typeof originalMessage.value === 'string'
        ? JSON.parse(originalMessage.value)
        : originalMessage.value;

    try {
      await this.notificationsService.handleOrderCreated(value.payload);
      console.log('✅ Order created notification sent');
    } catch (error) {
      console.error('❌ Error processing order.created:', error);
    }
  }

  @EventPattern('order.updated')
  async handleOrderUpdated(
    @Payload() message: any,
    @Ctx() context: KafkaContext,
  ) {
    console.log('📥 Received order.updated event');
    const originalMessage = context.getMessage();
    const value =
      typeof originalMessage.value === 'string'
        ? JSON.parse(originalMessage.value)
        : originalMessage.value;

    try {
      await this.notificationsService.handleOrderUpdated(value.payload);
      console.log('✅ Order updated notification sent');
    } catch (error) {
      console.error('❌ Error processing order.updated:', error);
    }
  }

  @EventPattern('user.registered')
  async handleUserRegistered(
    @Payload() message: any,
    @Ctx() context: KafkaContext,
  ) {
    console.log('📥 Received user.registered event');
    const originalMessage = context.getMessage();
    const value =
      typeof originalMessage.value === 'string'
        ? JSON.parse(originalMessage.value)
        : originalMessage.value;

    try {
      await this.notificationsService.handleUserRegistered(value.payload);
      console.log('✅ User registered notification sent');
    } catch (error) {
      console.error('❌ Error processing user.registered:', error);
    }
  }
}
