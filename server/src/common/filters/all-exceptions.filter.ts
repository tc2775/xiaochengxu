import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Response } from 'express';
import type { RequestWithId } from '../middleware/request-id.middleware';
import { createRequestId, pathnameOnly } from '../utils/request-id';

type ErrorBody = {
  statusCode: number;
  message: string | string[];
  timestamp: string;
  path: string;
  requestId: string;
};

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<RequestWithId>();
    const isProd = (process.env.NODE_ENV || 'development') === 'production';

    const requestId =
      request.requestId ||
      (typeof response.getHeader('x-request-id') === 'string'
        ? String(response.getHeader('x-request-id'))
        : createRequestId());

    if (!response.getHeader('x-request-id')) {
      response.setHeader('x-request-id', requestId);
    }

    const { statusCode, message } = this.resolveError(exception);
    const path = pathnameOnly(request.originalUrl || request.url);

    // Server-side logging only (never send stack to client)
    if (!(exception instanceof HttpException) || statusCode >= 500) {
      const detail =
        exception instanceof Error
          ? exception.stack || exception.message
          : String(exception);
      if (!isProd) {
        this.logger.error(`requestId=${requestId} ${detail}`);
      } else {
        this.logger.error(
          `requestId=${requestId} Unhandled error status=${statusCode} path=${path}`,
        );
      }
    }

    const body: ErrorBody = {
      statusCode,
      message: this.sanitizeMessage(message),
      timestamp: new Date().toISOString(),
      path,
      requestId,
    };

    response.status(statusCode).json(body);
  }

  private resolveError(exception: unknown): {
    statusCode: number;
    message: string | string[];
  } {
    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const payload = exception.getResponse();
      let message: string | string[] = exception.message;

      if (typeof payload === 'string') {
        message = payload;
      } else if (payload && typeof payload === 'object') {
        const obj = payload as { message?: string | string[] };
        if (obj.message !== undefined) {
          message = obj.message;
        }
      }

      return { statusCode, message };
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      if (exception.code === 'P2002') {
        return {
          statusCode: HttpStatus.CONFLICT,
          message: '数据已存在，请勿重复提交',
        };
      }
      return {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: '服务器内部错误',
      };
    }

    if (
      exception instanceof Prisma.PrismaClientValidationError ||
      exception instanceof Prisma.PrismaClientInitializationError ||
      exception instanceof Prisma.PrismaClientRustPanicError ||
      exception instanceof Prisma.PrismaClientUnknownRequestError
    ) {
      return {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: '服务器内部错误',
      };
    }

    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: '服务器内部错误',
    };
  }

  private sanitizeMessage(message: string | string[]): string | string[] {
    if (Array.isArray(message)) {
      return message.map((item) => this.sanitizeText(String(item)));
    }
    return this.sanitizeText(String(message));
  }

  private sanitizeText(text: string): string {
    let out = text;
    out = out.replace(/[A-Za-z]:\\[^\s"'`]+/g, '[path]');
    out = out.replace(/\/(?:home|Users|var|tmp|opt|etc)\/[^\s"'`]+/g, '[path]');
    out = out.replace(
      /\b(SELECT|INSERT|UPDATE|DELETE|FROM|WHERE|JOIN)\b[\s\S]{0,200}/gi,
      '[sql]',
    );
    out = out.replace(/prisma\.[a-zA-Z0-9_.]+/g, '[prisma]');
    out = out.replace(/DATABASE_URL[^\s]*/gi, '[redacted]');
    out = out.replace(
      /\b(password|token|authorization|jwt|secret)\b\s*[:=]\s*[^\s,;]+/gi,
      '$1=[redacted]',
    );
    if (
      /at\s+\S+\s+\(/.test(out) ||
      /node_modules/.test(out) ||
      /Invalid `prisma\./i.test(text)
    ) {
      return '服务器内部错误';
    }
    return out;
  }
}
