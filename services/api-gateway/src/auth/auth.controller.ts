import {
  Controller,
  Post,
  Body,
  Get,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ProxyService } from '../proxy/proxy.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private proxyService: ProxyService) {}

  @Post('register')
  async register(@Body() body: any) {
    return this.proxyService.forward('auth', 'POST', '/auth/register', body);
  }

  @Post('login')
  async login(@Body() body: any) {
    return this.proxyService.forward('auth', 'POST', '/auth/login', body);
  }

  @UseGuards(JwtAuthGuard)
  @Post('refresh')
  async refresh(
    @Request() req: { user: { sub: string }; headers: any },
    @Body() body: any,
  ) {
    return this.proxyService.forward('auth', 'POST', '/auth/refresh', body, {
      headers: { Authorization: req.headers?.['authorization'] },
    });
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout')
  async logout(@Request() req: { user: { sub: string }; headers: any }) {
    return this.proxyService.forward('auth', 'POST', '/auth/logout', {}, {
      headers: { Authorization: req.headers?.['authorization'] },
    });
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async getProfile(@Request() req: { user: { sub: string }; headers: any }) {
    return this.proxyService.forward('auth', 'GET', '/auth/me', undefined, {
      headers: { Authorization: req.headers?.['authorization'] },
    });
  }
}
