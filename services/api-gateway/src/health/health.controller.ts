import { Controller, Get } from '@nestjs/common';
import { ProxyService } from '../proxy/proxy.service';

@Controller('health')
export class HealthController {
  constructor(private proxyService: ProxyService) {}

  @Get()
  async check() {
    const services: Record<string, string> = {};

    // Verificar saúde de cada serviço
    const serviceChecks = ['auth', 'orders', 'notifications'] as const;

    await Promise.all(
      serviceChecks.map(async (service) => {
        try {
          await this.proxyService.forward(service, 'GET', '/health');
          services[service] = 'healthy';
        } catch {
          services[service] = 'unhealthy';
        }
      }),
    );

    const allHealthy = Object.values(services).every((s) => s === 'healthy');

    return {
      status: allHealthy ? 'ok' : 'degraded',
      service: 'api-gateway',
      timestamp: new Date().toISOString(),
      services,
    };
  }
}
