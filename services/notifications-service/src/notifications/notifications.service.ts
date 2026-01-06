import { Injectable, Inject } from '@nestjs/common';
import Redis from 'ioredis';
import { v4 as uuidv4 } from 'uuid';
import { REDIS_CLIENT } from '../redis/redis.module';

export interface Notification {
  id: string;
  userId: string;
  type: 'ORDER_CREATED' | 'ORDER_UPDATED' | 'USER_REGISTERED';
  title: string;
  message: string;
  read: boolean;
  createdAt: Date;
}

@Injectable()
export class NotificationsService {
  constructor(@Inject(REDIS_CLIENT) private redis: Redis) {}

  async createNotification(
    userId: string,
    type: Notification['type'],
    title: string,
    message: string,
  ): Promise<Notification> {
    const notification: Notification = {
      id: uuidv4(),
      userId,
      type,
      title,
      message,
      read: false,
      createdAt: new Date(),
    };

    // Armazenar no Redis como lista do usuário
    await this.redis.lpush(
      `notifications:${userId}`,
      JSON.stringify(notification),
    );

    // Manter apenas as últimas 100 notificações
    await this.redis.ltrim(`notifications:${userId}`, 0, 99);

    console.log(`📨 Notification created for user ${userId}: ${title}`);

    return notification;
  }

  async getUserNotifications(
    userId: string,
    page = 1,
    limit = 20,
  ): Promise<{ items: Notification[]; total: number }> {
    const start = (page - 1) * limit;
    const end = start + limit - 1;

    const [notifications, total] = await Promise.all([
      this.redis.lrange(`notifications:${userId}`, start, end),
      this.redis.llen(`notifications:${userId}`),
    ]);

    return {
      items: notifications.map((n) => JSON.parse(n)),
      total,
    };
  }

  async markAsRead(userId: string, notificationId: string): Promise<void> {
    const notifications = await this.redis.lrange(
      `notifications:${userId}`,
      0,
      -1,
    );

    const updatedNotifications = notifications.map((n) => {
      const notification = JSON.parse(n);
      if (notification.id === notificationId) {
        notification.read = true;
      }
      return JSON.stringify(notification);
    });

    // Atualizar lista
    await this.redis.del(`notifications:${userId}`);
    if (updatedNotifications.length > 0) {
      await this.redis.rpush(`notifications:${userId}`, ...updatedNotifications);
    }
  }

  async markAllAsRead(userId: string): Promise<void> {
    const notifications = await this.redis.lrange(
      `notifications:${userId}`,
      0,
      -1,
    );

    const updatedNotifications = notifications.map((n) => {
      const notification = JSON.parse(n);
      notification.read = true;
      return JSON.stringify(notification);
    });

    await this.redis.del(`notifications:${userId}`);
    if (updatedNotifications.length > 0) {
      await this.redis.rpush(`notifications:${userId}`, ...updatedNotifications);
    }
  }

  async getUnreadCount(userId: string): Promise<number> {
    const notifications = await this.redis.lrange(
      `notifications:${userId}`,
      0,
      -1,
    );

    return notifications.filter((n) => !JSON.parse(n).read).length;
  }

  // Handlers para eventos Kafka
  async handleOrderCreated(data: {
    orderId: string;
    userId: string;
    totalAmount: number;
    itemsCount: number;
  }): Promise<void> {
    await this.createNotification(
      data.userId,
      'ORDER_CREATED',
      'Pedido Criado!',
      `Seu pedido #${data.orderId.slice(0, 8)} foi criado com sucesso! Total: R$ ${data.totalAmount.toFixed(2)} (${data.itemsCount} itens)`,
    );
  }

  async handleOrderUpdated(data: {
    orderId: string;
    userId: string;
    previousStatus: string;
    newStatus: string;
  }): Promise<void> {
    const statusMessages: Record<string, string> = {
      CONFIRMED: 'foi confirmado',
      PROCESSING: 'está sendo preparado',
      SHIPPED: 'foi enviado',
      DELIVERED: 'foi entregue',
      CANCELLED: 'foi cancelado',
    };

    const message =
      statusMessages[data.newStatus] || `status alterado para ${data.newStatus}`;

    await this.createNotification(
      data.userId,
      'ORDER_UPDATED',
      'Atualização do Pedido',
      `Seu pedido #${data.orderId.slice(0, 8)} ${message}!`,
    );
  }

  async handleUserRegistered(data: {
    userId: string;
    email: string;
    name: string;
  }): Promise<void> {
    await this.createNotification(
      data.userId,
      'USER_REGISTERED',
      'Bem-vindo!',
      `Olá ${data.name}! Sua conta foi criada com sucesso. Comece a fazer seus pedidos agora!`,
    );
  }
}
