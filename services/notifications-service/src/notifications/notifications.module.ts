import { Module } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';
import { KafkaConsumerController } from './kafka-consumer.controller';

@Module({
  controllers: [NotificationsController, KafkaConsumerController],
  providers: [NotificationsService],
})
export class NotificationsModule {}
