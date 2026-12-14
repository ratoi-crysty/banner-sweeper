import '@nestjs/config';
import { Logger } from '@nestjs/common';
import { HttpAdapterHost, NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import { setupSwagger } from './swagger';
import { UniqueViolationFilter } from './app/core/filters/unique-violation.filter';
import { NestExpressApplication } from '@nestjs/platform-express';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const globalPrefix = 'api';

  const { httpAdapter } = app.get(HttpAdapterHost);

  app.set('trust proxy', process.env['TRUST_PROXY'] ?? 'loopback'); // e.g. 1, or 'loopback, 172.16.0.0/12' for Docker

  app.setGlobalPrefix(globalPrefix);
  app.useGlobalFilters(new UniqueViolationFilter(httpAdapter));

  const port = process.env.PORT || 3000;

  setupSwagger(app);

  await app.listen(port);
  // Set when Nx waits for this server to be ready
  if (process.env.NX_READY_SIGNAL_SOCKET) {
    try {
      // Function keeps TypeScript and bundlers from rewriting or bundling the import
      const load = new Function('s', 'return import(s)') as (
        s: string,
      ) => Promise<{ emitReadySignal(server: unknown): boolean }>;
      (await load('@nx/js/ready-signal')).emitReadySignal(app.getHttpServer());
    } catch {
      // @nx/js isn't installed
    }
  }
  Logger.log(`🚀 Application is running on: http://localhost:${port}/${globalPrefix}`);
}

bootstrap();
