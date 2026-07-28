import {
  Controller,
  Get,
  ServiceUnavailableException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  check() {
    return {
      status: 'ok',
      service: '88bi8-crm-server',
    };
  }

  /** Liveness: process is up (no DB check) */
  @Get('live')
  live() {
    return {
      status: 'ok',
      service: '88bi8-crm-server',
    };
  }

  /** Readiness: database connectivity */
  @Get('ready')
  async ready() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return {
        status: 'ready',
        database: 'connected',
      };
    } catch {
      // Do not expose connection strings, SQL, or Prisma internals
      throw new ServiceUnavailableException('服务暂未就绪');
    }
  }
}
