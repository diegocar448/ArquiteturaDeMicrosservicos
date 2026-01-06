import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosRequestConfig, Method } from 'axios';

export interface ProxyOptions {
  userId?: string;
  headers?: Record<string, string>;
}

@Injectable()
export class ProxyService {
  private readonly serviceUrls: Record<string, string>;

  constructor(private configService: ConfigService) {
    this.serviceUrls = {
      auth: this.configService.get('AUTH_SERVICE_URL') || 'http://localhost:3002',
      orders:
        this.configService.get('ORDERS_SERVICE_URL') || 'http://localhost:3003',
      notifications:
        this.configService.get('NOTIFICATIONS_SERVICE_URL') ||
        'http://localhost:3004',
    };
  }

  async forward(
    service: 'auth' | 'orders' | 'notifications',
    method: Method,
    path: string,
    data?: any,
    options?: ProxyOptions,
  ): Promise<any> {
    const baseUrl = this.serviceUrls[service];

    if (!baseUrl) {
      throw new HttpException(
        `Service ${service} not configured`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    const url = `${baseUrl}${path}`;

    const config: AxiosRequestConfig = {
      method,
      url,
      data,
      headers: {
        'Content-Type': 'application/json',
        ...(options?.userId && { 'x-user-id': options.userId }),
        ...options?.headers,
      },
      timeout: 10000, // 10 segundos timeout
    };

    try {
      const response = await axios(config);
      return response.data;
    } catch (error: any) {
      if (error.response) {
        // Erro retornado pelo serviço downstream
        throw new HttpException(
          error.response.data?.message || error.response.data || 'Service error',
          error.response.status || HttpStatus.INTERNAL_SERVER_ERROR,
        );
      } else if (error.code === 'ECONNREFUSED') {
        throw new HttpException(
          `Service ${service} is unavailable`,
          HttpStatus.SERVICE_UNAVAILABLE,
        );
      } else {
        throw new HttpException(
          'Internal gateway error',
          HttpStatus.INTERNAL_SERVER_ERROR,
        );
      }
    }
  }
}
