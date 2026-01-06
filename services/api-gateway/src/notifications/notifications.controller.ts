import {
  Controller,
  Get,
  Patch,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ProxyService } from '../proxy/proxy.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private proxyService: ProxyService) {}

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
      'notifications',
      'GET',
      `/notifications${queryString}`,
      undefined,
      { userId: req.user.sub },
    );
  }

  @Get('unread-count')
  async getUnreadCount(@Request() req: { user: { sub: string } }) {
    return this.proxyService.forward(
      'notifications',
      'GET',
      '/notifications/unread-count',
      undefined,
      { userId: req.user.sub },
    );
  }

  @Patch(':id/read')
  async markAsRead(
    @Request() req: { user: { sub: string } },
    @Param('id') id: string,
  ) {
    return this.proxyService.forward(
      'notifications',
      'PATCH',
      `/notifications/${id}/read`,
      undefined,
      { userId: req.user.sub },
    );
  }

  @Patch('read-all')
  async markAllAsRead(@Request() req: { user: { sub: string } }) {
    return this.proxyService.forward(
      'notifications',
      'PATCH',
      '/notifications/read-all',
      undefined,
      { userId: req.user.sub },
    );
  }
}
