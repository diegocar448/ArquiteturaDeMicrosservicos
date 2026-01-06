import { Controller, Get, Inject } from '@nestjs/common';
import Redis from 'ioredis';
import { REDIS_CLIENT } from '../redis/redis.module';

@Controller('health')
export class HealthController {
  constructor(@Inject(REDIS_CLIENT) private redis: Redis) {}

  @Get()
  async check() {
    try {
      await this.redis.ping();

      return {
        status: 'ok',
        service: 'notifications-service',
        timestamp: new Date().toISOString(),
        redis: 'connected',
      };
    } catch (error) {
      return {
        status: 'error',
        service: 'notifications-service',
        timestamp: new Date().toISOString(),
        redis: 'disconnected',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}
