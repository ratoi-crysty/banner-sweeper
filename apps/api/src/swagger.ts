import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { INestApplication } from '@nestjs/common';

declare const __APP_VERSION__: string;

export function setupSwagger(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle('Agent example')
    .setVersion(__APP_VERSION__)
    .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }, 'access-token')
    .addSecurityRequirements('access-token')
    .build();
  const documentFactory = () => SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, documentFactory);
}
