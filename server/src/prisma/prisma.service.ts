import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private connected = false;
  private disconnecting = false;

  constructor() {
    const isProd = process.env.NODE_ENV === 'production';
    super({
      // Avoid query logs (may include bind parameters / PII) in production
      log: isProd ? ['error', 'warn'] : ['warn', 'error'],
    });
  }

  async onModuleInit() {
    if (this.connected) {
      return;
    }
    await this.$connect();
    this.connected = true;
  }

  async onModuleDestroy() {
    if (!this.connected || this.disconnecting) {
      return;
    }
    this.disconnecting = true;
    try {
      await this.$disconnect();
    } finally {
      this.connected = false;
      this.disconnecting = false;
    }
  }
}
