import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ProxyService } from '../proxy/proxy.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private proxyService: ProxyService) {}

  @Post()
  async create(
    @Request() req: { user: { sub: string } },
    @Body() body: any,
  ) {
    return this.proxyService.forward('orders', 'POST', '/orders', body, {
      userId: req.user.sub,
    });
  }

  @Get()
  async findAll(
    @Request() req: { user: { sub: string } },
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const query = new URLSearchParams();
    if (page) query.append('page', page);
    if (limit) query.append('limit', limit);
    const queryString = query.toString() ? `?${query.toString()}` : '';

    return this.proxyService.forward(
      'orders',
      'GET',
      `/orders${queryString}`,
      undefined,
      { userId: req.user.sub },
    );
  }

  @Get(':id')
  async findOne(
    @Request() req: { user: { sub: string } },
    @Param('id') id: string,
  ) {
    return this.proxyService.forward('orders', 'GET', `/orders/${id}`, undefined, {
      userId: req.user.sub,
    });
  }

  @Patch(':id/status')
  async updateStatus(
    @Request() req: { user: { sub: string } },
    @Param('id') id: string,
    @Body() body: any,
  ) {
    return this.proxyService.forward('orders', 'PATCH', `/orders/${id}/status`, body, {
      userId: req.user.sub,
    });
  }

  @Delete(':id')
  async cancel(
    @Request() req: { user: { sub: string } },
    @Param('id') id: string,
  ) {
    return this.proxyService.forward('orders', 'DELETE', `/orders/${id}`, undefined, {
      userId: req.user.sub,
    });
  }
}
